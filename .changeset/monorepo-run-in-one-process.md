---
'@bemoje/monorepo': minor
---

New functions to run the tooling of a monorepo in one process:

- `selectWorkspaces`: the workspaces that directory names, paths from the repo root, package names or globs over any of them select, as words or comma-separated. A selector that matches nothing is an error.
- `runWorkspaceTasks`: runs a task for each workspace, up to a number at a time, if asked each after the workspaces it depends on and nothing new after a failure, and tells what became of each.
- `runChild`: starts a child process without waiting in this process, captures its output line by line or leaves it to the terminal, and gives its exit code.
- `findPackageBin`: the bin file of an installed package, to run with node. `mergeToolArgs`: the default arguments of a tool with the words given, without a default that the words name themselves.
- `getAppBuildOptions`: how an app is built, read and checked from the `devkit.build` field of its package.json. The published package.json of an app leaves that field out.
