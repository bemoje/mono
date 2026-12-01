---
'@bemoje/monorepo': patch
---

- `findWorkspace` finds a workspace by a path with a trailing slash or a leading `./` (`libs/string/`, `.\libs\string\`).
- `getAllWorkspacePaths`, `getAllWorkspacePackageJsons` and `getAllWorkspacePackageNames` read the workspaces as `getWorkspaces` does: a folder that matches the patterns but has no package.json is not a workspace (`getAllWorkspacePackageJsons` threw on one), and the paths are sorted.
