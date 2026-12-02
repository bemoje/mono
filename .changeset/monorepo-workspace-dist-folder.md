---
'@bemoje/monorepo': minor
---

The finished build of a workspace is in `.dist/<path of the workspace>` in the repo root:

- New: `getWorkspaceDistDirpath(rootDirpath, workspace)` gives that folder, such as `.dist/libs/string`.
- New: `moveWorkspaceBuild(rootDirpath, workspace, { attempts, waitMs })` moves the workspace's `dist` folder there, in place of what is there, and tries again when a file in it is open in another program (EPERM, EBUSY, ENOTEMPTY, EACCES).
- New: `removeWorkspaceBuild(rootDirpath, workspace, { attempts, waitMs })` removes the finished build of a workspace from `.dist`, if there is one, and has node try again while a file in it is open in another program.
- `createBuildRecord` takes the workspace instead of its folder, and looks at the build in `.dist`: that is where it reads and writes the commit the build was made at.
