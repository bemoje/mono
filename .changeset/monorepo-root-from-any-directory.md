---
'@bemoje/monorepo': patch
---

Fixes to how the repo root and its workspaces are found:

- `getRepoRootDirpath()`: called without an argument, it looks from the current working directory as it is at that call. It kept the answer of its first call, also after the working directory had changed.
- `getRepoRootDirpath`, `getWorkspaces`, `getWorkspaceDirpaths` and `getAllWorkspacePaths` take the object form of `workspaces` in the root package.json (`{ "packages": [...] }`). They threw a TypeError on it.
- `getWorkspaceDirpaths`, `getAllWorkspacePaths`, `getAllWorkspacePackageJsons` and what is built on them (`getAllWorkspacePackageNames`, `findWorkspacePackageName`) match the patterns from the repo root. They matched from the current working directory, so from a directory inside the repo they found nothing.
- The error of `getRepoRootDirpath` when there is no repo now reads `No package.json with "workspaces" in <directory> or in a directory above it.`
