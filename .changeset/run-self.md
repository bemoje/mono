---
'@bemoje/run': minor
---

`runSelf(args, options)` and `runSelfSync` start the program of this process again, with other arguments: the same node, its flags (`process.execArgv`, such as the loader of tsx) and the same script. For a CLI that runs one of its commands as a child, with `detached: true` one that goes on when it ends.
