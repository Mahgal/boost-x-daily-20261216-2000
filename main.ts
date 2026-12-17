// Entry-list auditor for boost-x-daily-20261216-2000.
//
// The competition hands in a POSTS.json naming up to four public X posts.
// This program is the local gatekeeper for that file: it reads the list,
// refuses anything that is not exactly one to four distinct, bare, HTTPS
// status addresses from a single account, and otherwise echoes the file
// back byte for byte so the handed-in artifact is provably the audited one.
//
// It uses only the Node standard library and never touches the network:
// whether a post exists, quotes the right pool post, and carries the
// required words is judged by the house from the public record, while the
// shape of the list itself can and should be settled offline.

import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

type Verdict =
  | { ok: true; posts: string[]; handle: string }
  | { ok: false; problems: string[] };

const MAX_POSTS = 4;
const STATUS_PATH = /^\/([A-Za-z0-9_]{1,15})\/status\/([0-9]{1,25})$/;

// A placeholder sneaking in from a template is the classic silent failure:
// the list looks finished, the judge sees a dead address. Catch the usual
// spellings before anything else, case-insensitively.
const PLACEHOLDER_WORDS = [
  "placeholder",
  "example",
  "your-",
  "your_",
  "username",
  "handle",
  "todo",
  "tbd",
  "xxxx",
  "<handle>",
  "<id>",
  "status/123",
];

function looksLikePlaceholder(raw: string): boolean {
  const lower = raw.toLowerCase();
  return PLACEHOLDER_WORDS.some((word) => lower.includes(word));
}

// Validate one address and return its parts, or explain precisely why not.
// Bare means bare: no query string, no fragment, no trailing path segments,
// no credentials, no port games. The host must be x.com itself, because a
// look-alike subdomain is not the public record the house will read.
function parseStatusUrl(
  raw: unknown,
  index: number,
  problems: string[],
): { handle: string; id: string } | null {
  const label = `posts[${index}]`;
  if (typeof raw !== "string") {
    problems.push(`${label} is not a string`);
    return null;
  }
  if (raw.trim() !== raw || raw.length === 0) {
    problems.push(`${label} is empty or padded with whitespace`);
    return null;
  }
  if (looksLikePlaceholder(raw)) {
    problems.push(`${label} still looks like a template placeholder`);
    return null;
  }
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    problems.push(`${label} is not a parseable URL`);
    return null;
  }
  if (url.protocol !== "https:") {
    problems.push(`${label} must use https, not ${url.protocol}`);
    return null;
  }
  if (url.hostname !== "x.com") {
    problems.push(`${label} must be on x.com, not ${url.hostname}`);
    return null;
  }
  if (url.username !== "" || url.password !== "" || url.port !== "") {
    problems.push(`${label} carries credentials or a port`);
    return null;
  }
  if (url.search !== "" || url.hash !== "") {
    problems.push(`${label} carries a query string or fragment`);
    return null;
  }
  const match = STATUS_PATH.exec(url.pathname);
  if (match === null) {
    problems.push(`${label} path is not /<handle>/status/<id>`);
    return null;
  }
  const handle = match[1];
  const id = match[2];
  if (id.startsWith("0")) {
    problems.push(`${label} status id has a leading zero`);
    return null;
  }
  // Rebuilding the address from its parts and comparing catches spellings
  // that parse but are not canonical, such as percent-encoded digits.
  if (`https://x.com/${handle}/status/${id}` !== raw) {
    problems.push(`${label} is not in canonical bare form`);
    return null;
  }
  return { handle, id };
}

// Audit the decoded JSON value as a whole. Every problem is collected
// rather than stopping at the first, so one run shows everything to fix.
function auditList(value: unknown): Verdict {
  const problems: string[] = [];
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return { ok: false, problems: ["top level is not a JSON object"] };
  }
  const keys = Object.keys(value);
  if (keys.length !== 1 || keys[0] !== "posts") {
    problems.push(
      `top level must have exactly one key, "posts"; found ${keys.join(", ") || "none"}`,
    );
  }
  const posts = (value as { posts?: unknown }).posts;
  if (!Array.isArray(posts)) {
    problems.push('"posts" is not an array');
    return { ok: false, problems };
  }
  if (posts.length === 0) {
    problems.push('"posts" is empty; an entry needs at least one post');
  }
  if (posts.length > MAX_POSTS) {
    problems.push(
      `"posts" has ${posts.length} entries; the cap is ${MAX_POSTS}`,
    );
  }
  const parsed: { handle: string; id: string }[] = [];
  posts.forEach((raw, index) => {
    const one = parseStatusUrl(raw, index, problems);
    if (one !== null) parsed.push(one);
  });
  const seenIds = new Set<string>();
  for (const { id } of parsed) {
    if (seenIds.has(id)) {
      problems.push(`status id ${id} is listed more than once`);
    }
    seenIds.add(id);
  }
  const handles = new Set(parsed.map((p) => p.handle.toLowerCase()));
  if (handles.size > 1) {
    problems.push(
      `posts come from ${handles.size} accounts (${[...handles].join(", ")}); one entry, one account`,
    );
  }
  if (problems.length > 0) return { ok: false, problems };
  return {
    ok: true,
    posts: posts as string[],
    handle: parsed[0].handle,
  };
}

// Self-tests run on every invocation. They are cheap, they cannot drift
// out of sync with the auditor because they call it directly, and they
// turn a silent regression in the checks above into a loud failure here.
function selfTest(): void {
  const good = {
    posts: [
      "https://x.com/SomeBuilder/status/2133372328470032552",
      "https://x.com/SomeBuilder/status/2133373534550507715",
    ],
  };
  const cases: { name: string; value: unknown; ok: boolean }[] = [
    { name: "two clean posts", value: good, ok: true },
    { name: "single post", value: { posts: [good.posts[0]] }, ok: true },
    { name: "empty list", value: { posts: [] }, ok: false },
    {
      name: "five posts over the cap",
      value: {
        posts: [1, 2, 3, 4, 5].map(
          (n) => `https://x.com/SomeBuilder/status/213337232847003255${n}`,
        ),
      },
      ok: false,
    },
    {
      name: "duplicate id",
      value: { posts: [good.posts[0], good.posts[0]] },
      ok: false,
    },
    {
      name: "two accounts",
      value: {
        posts: [good.posts[0], "https://x.com/Other/status/2133373534550507715"],
      },
      ok: false,
    },
    {
      name: "http instead of https",
      value: { posts: ["http://x.com/SomeBuilder/status/2133372328470032552"] },
      ok: false,
    },
    {
      name: "query string",
      value: { posts: [`${good.posts[0]}?s=20`] },
      ok: false,
    },
    {
      name: "fragment",
      value: { posts: [`${good.posts[0]}#reply`] },
      ok: false,
    },
    {
      name: "photo suffix path",
      value: { posts: [`${good.posts[0]}/photo/1`] },
      ok: false,
    },
    {
      name: "look-alike host",
      value: { posts: ["https://www.x.com/SomeBuilder/status/2133372328470032552"] },
      ok: false,
    },
    {
      name: "placeholder handle",
      value: { posts: ["https://x.com/<handle>/status/2133372328470032552"] },
      ok: false,
    },
    {
      name: "extra top-level key",
      value: { posts: good.posts, note: "extra" },
      ok: false,
    },
    { name: "posts not an array", value: { posts: good.posts[0] }, ok: false },
    { name: "top level is an array", value: good.posts, ok: false },
    {
      name: "non-string entry",
      value: { posts: [2133372328470032552] },
      ok: false,
    },
  ];
  for (const { name, value, ok } of cases) {
    const verdict = auditList(value);
    if (verdict.ok !== ok) {
      throw new Error(
        `self-test "${name}" expected ok=${ok}, got ${JSON.stringify(verdict)}`,
      );
    }
  }
}

function main(): void {
  selfTest();
  const here = dirname(fileURLToPath(import.meta.url));
  const inputPath = process.argv[2] ?? join(here, "POSTS.json");
  const outputPath = process.argv[3] ?? join(here, "POSTS.out.json");
  if (inputPath === outputPath) {
    // Auditing a file onto itself would destroy the evidence that the
    // bytes checked are the bytes shipped; refuse instead of truncating.
    console.error("input and output paths must differ");
    process.exit(1);
  }
  const raw = readFileSync(inputPath);
  let decoded: unknown;
  try {
    decoded = JSON.parse(raw.toString("utf8"));
  } catch (error) {
    console.error(`POSTS.json is not valid JSON: ${(error as Error).message}`);
    process.exit(1);
  }
  const verdict = auditList(decoded);
  if (!verdict.ok) {
    for (const problem of verdict.problems) console.error(`- ${problem}`);
    process.exit(1);
  }
  // Copy the audited bytes exactly. Re-serializing would risk the file
  // that ships differing from the file that was checked, even if only in
  // whitespace, and byte identity is what makes the double run meaningful.
  writeFileSync(outputPath, raw);
  console.log(
    `ok: ${verdict.posts.length} post(s) from @${verdict.handle}, copied byte for byte`,
  );
}

main();
