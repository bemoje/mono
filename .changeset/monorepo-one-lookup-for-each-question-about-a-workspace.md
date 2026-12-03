---
'@bemoje/monorepo': minor
'@bemoje/devkit': patch
---

For `@bemoje/monorepo`:

- New `findWorkspaceContaining(path)`: the workspace that a path is in, the innermost one where workspaces are nested. New `findImportedWorkspace(specifier)`: the workspace that a package name, or a name with a subpath, names. `findWorkspace` also takes an absolute path.
- New `getWorkspaceKind(workspace)` and `WorkspaceKind`: whether a workspace is a lib or an app, by the folder it is directly in. `getLibWorkspaces`, `getLibNodeTies`, `getWorkspaceEntryPoint`, `getMissingDependencyCommands` and `getChangesetStatus` decide by it. They went by `origin`, which is the name of the checkout folder for a workspace that lies in the repo root, so such a workspace counted as a lib in a checkout folder named `libs`.
- New `LibBuiltFile`: the files of a built lib by what they are (`code`, `types`, `sourceMap`).
- `getWorkspaceDirpaths` takes the repo root, leaves out a folder with no package.json, and gives its paths sorted. `getWorkspaces` is built on it.
- `findWorkspacePackageName` is deprecated and will be removed in the next major version: it is `findWorkspace(name)?.name`. 

For `@bemoje/devkit`:

- The tsup config that `create-libs-workspace` writes from the built-in template no longer has `dtsResolve`, which is no option of tsup.
- `publish` reads NPM_TOKEN from the .env file with node's own parser: a line that starts with `export`, a comment after a value and spaces around the `=` are understood.
