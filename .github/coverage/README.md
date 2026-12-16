# Berry Rhythm authored coverage

Run from the repository root with Node, npm and Chromium available:

```sh
npm ci --ignore-scripts
npm ci --prefix .github/coverage --ignore-scripts
CHROMIUM_EXECUTABLE=/path/to/chromium npm --prefix .github/coverage run coverage
```

Omit the variable if the browser for the locked Playwright version is installed.
The test-only loopback server instruments the sole authored runtime, game.ts,
without overwriting the shipped JavaScript. Real Chromium exercises the round
timer with Playwright's controlled clock, including missed and clean rounds,
early and late hits, stray input, restart, help, and play without Web Audio.
External requests are blocked. The report is opt-in, not a CI or merge gate.

The browser checks also cover dropped input, repeated starts, help backdrop
handling, suspended audio, and reporting missing game markup. Set
`COVERAGE_LOCAL_SANDBOX=1` to enable Chromium's sandbox on a host that supports
it, and `COV_REPORT` to save the raw Istanbul map to a path of your choice.
