---
'@bemoje/devkit': major
---

The task `install` is removed, and with it `dk tasks install` and `dk run install`: devkit runs once the repo is installed, and the gates run `yarn install` themselves. `eslint`, `prettier`, `knip` and `typecheck` run on the whole repo every time they are in a run, and the cache of each tool (`.cache/eslint`, `.cache/prettier`, `.cache/knip`, the `tsBuildInfoFile` of each project) decides what there is to do: the record of `dk run` no longer skips them or picks their files. `--force` deletes the cache of each first. A glob given to `eslint` or `prettier` still narrows it, also one with a `!` in front. With `--fix` they still start after the fixers (`missing-dependencies`, `readme`, then `eslint`, then `prettier`), and `typecheck` and `knip` after all of them, also without `--fix`. `dk report repo` no longer reports the files of `knip` and `typescript`.
