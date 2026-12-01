---
'@bemoje/devkit': patch
---

- `fix-missing-dependencies` runs each command once, and asks once. With workspaces in both `libs` and `apps` it ran the commands for the libs a second time. With `--add-to-staged` it also ran the path of a package.json as if it were a command, which failed. When nothing is missing it no longer asks whether to run the commands.
- `fix-index-ts` takes the libs to be the workspaces in `libs`. It took every folder in `libs`, and failed on one without a package.json.
- devkit loads only the functions of `@bemoje/monorepo` that a command uses, so it starts faster.
