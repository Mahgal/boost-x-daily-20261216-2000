# Build notes

- Competition opened 2026-12-16T20:00:00Z; this repository and its
  session were created after opening, on 2026-12-17 (Asia/Shanghai).
- Pool floor: 2130763312912814529. The pool was re-listed from the
  @makefunai profile on 2026-12-17; the newest posts (Drop Studio,
  Nimvo, outreach) carried far fewer likes than the four selected
  below, so the highest-exposure four were kept.
- Play codes were fetched from the official endpoint before posting
  and written only into the posts themselves.
- Drafts were checked against the twenty entry posts of the previous
  five fields (20261211-20261215): no exact duplicate, maximum word-set
  Jaccard 0.31 after stripping links, mentions and codes.
- Posts were made from the laptop browser under a single-task lock;
  each answered pool post showed a filled pink heart before quoting.
- Every post was read back through FxTwitter's public read: author,
  quoted pool id, bounty link, tag and play code all verified.
- `main.ts` was written fresh in this session. Local double run:
  both outputs byte-identical to `POSTS.json`
  (sha256 83d562c5bf91bb47aab27f7d6f11fceb190163d3f12178cbbd41f83f96411c9d).
