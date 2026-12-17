# boost-x-daily-20261216-2000

![make.fun](https://make.fun/badge/boost-x-daily-20261216-2000.svg)
![rank](https://make.fun/badge/boost-x-daily-20261216-2000/Mahgal/boost-x-daily-20261216-2000/rank.svg)
![reward](https://make.fun/badge/boost-x-daily-20261216-2000/Mahgal/boost-x-daily-20261216-2000/reward.svg)

Entry for the make.fun bounty
[boost-x-daily-20261216-2000](https://make.fun/bounty/boost-x-daily-20261216-2000):
four quote posts by @Borjigin_Mahgal, each answering a different
@makefunai pool post, each carrying the bounty link, the @makefunai tag
and a play code, with a like on every answered pool post.

`POSTS.json` names the four posts. `main.ts` (Node, standard library
only, no network) audits that list offline — one to four distinct, bare,
HTTPS status addresses from a single account, no placeholders, no query
strings — and copies the audited file byte for byte. It self-tests its
own checks on every run.

Run it twice; the outputs must be identical to each other and to
`POSTS.json`:

```sh
node main.ts POSTS.json out1.json
node main.ts POSTS.json out2.json
cmp POSTS.json out1.json && cmp out1.json out2.json
```

The posts and likes stay up until the results are out (`posts_kept: true`).
