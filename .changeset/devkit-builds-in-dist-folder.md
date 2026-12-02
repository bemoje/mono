---
'@bemoje/devkit': minor
---

The finished builds and the coverage report are in one folder, `.dist` in the repo root:

- `build-lib` and `build-app` still build and check in the workspace's `dist` folder. A build that passed every check is then moved to `.dist/libs/<dirname>` or `.dist/apps/<dirname>`; when Windows refuses the move because another program has a file open, it is tried again a few times before the build fails. The build of the version before is removed from `.dist` when a build starts, so a build that fails leaves nothing there that could pass for the new version; when it cannot be removed, the build fails with a message that names the folder. A build that failed stays in the workspace's `dist` folder, to be looked at.
- A build is skipped as current when the build in `.dist` is one of the files as they are now.
- `publish` publishes the build in `.dist`, and reads its version from there.
- `clear-node-modules` removes `.dist`, and a `dist` folder that a failed build left in a workspace.
- `build-readme` reads the coverage summary from the folder that `vitest.config.js` names for the report, as `missing-coverage-files` does. That is now `.dist/coverage` (it was `.coverage/html`).
