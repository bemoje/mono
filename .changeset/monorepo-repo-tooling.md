---
'@bemoje/monorepo': minor
---

New functions for the tooling of a monorepo:

- Builds: `createLibPublishedPackageJson`, `createAppPublishedPackageJson`, `getLibBundleExternals`, `getAppBundleExternals`, `getAppBundleImportProblems`, `getLibBuiltFiles`, `getAppBuiltFiles`, `getPublishedDependencyRange`, `getTypesPackageName`, `stripReadmeLinks`, `createBuildRecord` and `getPackageJsonPublishedFields`.
- Workspaces: `getLibWorkspaces`, `getLibDirnames`, `getLibsExports`, `getWorkspaceDependencyClosure`, `findWorkspaceDependencyCycle`, `getWorkspaceEntryPoint`, `toWorkspaceName`, `createLibIndexFiles` and `getEmptyWorkspaceFiles`.
- Running yarn and asking npm: `runYarn`, `getWorkspacesForeachArgs` and `getPublishedVersion`, which asks npm without waiting in this process.
- Imports, dependencies and docs: `getTopImports`, `getMissingDependencyCommands`, `tsDocExtractAllComments`, `getNamedExportTsDocSummary`, `checkLibsTsDoc` and `getLocalImportClosure`.
- Changesets: `getChangesetStatus`, `readChangesets` and `writeChangeset`.
