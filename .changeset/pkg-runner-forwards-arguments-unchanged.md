---
'pkg-runner': patch
---

Every argument reaches the script unchanged: npm no longer takes a flag such as `--watch` as its own, yarn classic no longer drops what is before a `--`, and empty arguments and leading or trailing spaces are kept. A script named like a command of `yarn` or `pnpm`, such as `config`, is run as a script.

The scripts selected before a cancelled search stay selected whatever their names hold, and why a restart failed is shown.
