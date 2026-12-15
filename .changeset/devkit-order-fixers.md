---
'@bemoje/devkit': minor
---

The gates are no longer refused for fixers that each write what the other reads: `dk run` orders them and prints a warning in yellow for each task that may have to come last. With `--fix`, `prettier` runs after the other fixers and `eslint`, and `knip` depends on `index-ts` and `missing-dependencies`.
