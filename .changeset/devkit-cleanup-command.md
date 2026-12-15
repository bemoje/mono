---
'@bemoje/devkit': major
---

The tasks `empty-files`, `dash-chars` and `index-ts` are removed, and with them `dk tasks <name>` and `dk run <name>` for each. `dk cleanup` (`cl`) does the three jobs in one run: it deletes the empty files of the workspaces, replaces the em dash with a hyphen in the files of the repo, and then writes the `src/index.ts`, its test and the `exports` of every lib. Run it where you ran those tasks. `dk tasks coverage` no longer stops at the first failing test.
