---
'@bemoje/devkit': minor
---

`clear-node-modules` takes `--dry-run`, which only lists what would be removed. It now also removes `.dist` (the finished builds and the coverage report), a `dist` folder that a failed build left in a lib or app, and the caches (`.cache`), next to the lock file and the `node_modules` folders of the repo and its workspaces. It no longer looks for `package-lock.json` files.

`missing-coverage-files` now exits with 1 when a file is not covered in full, without `--check`: the option is on by default. `--no-check` only lists the files, as the command did before.
