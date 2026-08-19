# Measured results

`@legendapp/list` 3.3.7, installed from npm by this repo's own `package.json`. No fork, no patch,
no vendored build — the bundle's only library source is `node_modules/@legendapp/list/react.mjs`.

Produced from a clean checkout with `npm ci && node run.mjs --n=20` (variant A, the control):

```
lib=npm  n=20  variant=A

scenario              pass    missing  med err   p95 err   med settle  corrections
open-newest           20/20   0        0.0px     0.0px     771ms       0
hit-cold              20/20   0        0.3px     0.3px     757ms       3
hit-warm              20/20   0        0.3px     0.3px     1023ms      3
hit-two-phase         0/20    0        118.1px   118.1px   832ms       9
hit-prepend           0/20    20       -         -         772ms       9
hit-late-images       0/20    0        1297.7px  1297.7px  829ms       3
send-at-end           20/20   0        0.0px     0.0px     770ms       0
page-up               0/20    20       -         -         772ms       8
resize-at-end         20/20   0        0.0px     0.0px     875ms       0
hit-then-end-anchor   20/20   0        0.0px     0.0px     1316ms      21
```

## Summary

**Pass 20/20:** `open-newest`, `hit-cold`, `hit-warm`, `send-at-end`, `resize-at-end`,
`hit-then-end-anchor`.

**Fail 0/20:**

- `hit-two-phase` — target lands ~118px below `viewPosition: 0.5`, every run.
- `hit-late-images` — target lands ~1298px below `viewPosition: 0.5`, every run.
- `hit-prepend` — target row is not in the rendered window at all when measured (20/20 missing).
- `page-up` — same: target row not in the rendered window (20/20 missing).

The four failures are fully deterministic here: identical medians and p95s across 20 runs, and
0/20 passes with no variance. The six passing scenarios are equally stable.

## Environment

- macOS 26.5.2, Apple Silicon (arm64)
- Google Chrome 151.0.7922.140, headless, via Playwright 1.50.1 (`channel: "chrome"`)
- Node 26.5.0
- React 19.2.0 / react-dom 19.2.0
- `@legendapp/list` 3.3.7
  (`sha512-Z6LvHZwds4Vn38bZKOrWpvh3Nde6o4c/ciQ3qy57/kNXqzjVTTqMoZRO2SZ00TwDzM0vLDesNWRglEbKyYhVuA==`)
