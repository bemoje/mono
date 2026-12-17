---
'@bemoje/monorepo': major
---

No function is given the repo root or the list of all workspaces: each calls `getRepoRootDirpath()` or `getWorkspaces()` itself.

- **Root removed** (parameter, default or `options.root`): `getWorkspaces`, `getWorkspaceDirpaths`, `getWorkspaceProblems`, `getLibWorkspaces`, `getEmptyWorkspaceFiles`, `getDependencyGraphFull`, `getLibsExports`, `getLibsExportsTsDoc`, `getChangedFilesSinceLastCommit`, `getChangedFilesSinceLastPush`, `getWorkspaceExports`, `getLocalImportClosure`, `Workspace.read`, `listRepoFiles`, `readChangesets`, `readIgnoreFileGlobs`, `getRepoTags`, `getRepoFileProblems`, `getCopiedNameProblems`, `getChangesetStatus`, `writeChangeset`, `getExternalDependencyVersions`, `createBuildRecord`, `moveWorkspaceBuild`, `removeWorkspaceBuild`, `createDependencyGraph`, `getLibNodeTies`, `getImportsRecursively`, `getTestsDependentOnChangesSinceLastCommit` and `getTestsDependentOnChangesSinceLastPush`.
- **List of workspaces removed** (parameter or `options.workspaces`): `selectWorkspaces`, `toWorkspaceName`, `findWorkspace`, `findImportedWorkspace`, `findWorkspaceContaining`, `findWorkspaceDependencyCycle`, `getWorkspaceDependencyClosure`, `getPublishedDependencyRange`, `getPrivateWorkspaceDependencies`, `createAppPublishedPackageJson`, `createLibPublishedPackageJson`, `getAppBundleExternals`, `getAppBundleImportProblems`, `getLocalImportClosure`, `createDependencyGraph`, `getLibNodeTies` and `runWorkspaceTasks` (it now follows dependencies through the whole repo). The type `GetLibNodeTiesOptions` is removed, with nothing left in it.
- `getWorkspaces()` is memoized for each repo root and returns a `readonly Workspace[]`: read once, and not to be changed. `DependencyGraph.workspaces` is `readonly` too.
