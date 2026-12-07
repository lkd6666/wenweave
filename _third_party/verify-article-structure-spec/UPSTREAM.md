# Upstream snapshot

This directory vendors the WeChat official article-structure specification
from <https://github.com/wechatjs/verify-article-structure-spec>.

- Fixed upstream commit: `5d0902c5b4c208a4f08c05deeeccf22082447847`
- Browser checker package: `verify-article-structure` v0.2.31
- License: MIT; see `LICENSE`.
- Bundled Dark Mode dependency: `mp-darkmode` v2.0.0-alpha.4, MIT; see
  `MP_DARKMODE_LICENSE`.

Vendored source consists of the official specification, the CLI engine
TypeScript source, its build manifest/lockfile, and the prebuilt browser bundle at
`cli/dist/verify-article-structure.browser.js`. The bundle was generated from
this exact source with `npm install --ignore-scripts --package-lock=false` and
`npm run build:browser` in the upstream `cli` directory.
Its SHA-256 is:

```text
ddec71644b45a88eed0add9d8d8c342342e60ca698876a32f454e5753c617336
```

Production code loads this checked-in browser bundle lazily inside the user's
browser inside an opaque sandboxed iframe (both for manual checks and for
SSE-delegated Agent checks when the user is online). When no editor client is
online, the backend runs a pure-Python static rule subset without launching a
server-side browser or Node.js. It never fetches or updates this snapshot at
runtime. Any upgrade must explicitly update this snapshot, its bundle hash,
tests, version metadata, and third-party notice.
