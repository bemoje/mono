---
'@bemoje/monorepo': major
'@bemoje/devkit': minor
---

Reading config never ends a command. An older published devkit is the backup for when the repo's own is broken, so it has to work in a repo whose config it does not fully understand: a key it does not know, and a value of the wrong form, are left out with a warning, and the command goes on.

For `@bemoje/monorepo`:

- New `getDevkitSettings(workspace)`: the `devkit` field of a workspace's package.json, checked, as `{ settings, problems }` (`DevkitSettings`, `ConfigProblem`). It never throws.
- **Changed, and no longer throwing:** `getLibPlatform` returns `{ platform, problems }`, `getAppBuildOptions` returns `{ options, problems }`, `getAppBundleExternals` has `problems` in what it returns, and `ChangesetStatus` has `problems`.
- **`Workspace.packageJson` is a `WorkspacePackageJson`:** the `PackageJson` of `@bemoje/types` with the typed `devkit` field, so a wrong platform or an unknown build setting does not compile.
- **Removed:** `findWorkspacePackageName` (it is `findWorkspace(name)?.name`) and `getAllWorkspacePaths` (it is `getWorkspaceDirpaths`).
- `getWorkspaceDirpaths` leaves out the repo root where a pattern of `workspaces` names it, under any spelling, and the new `getWorkspacePatternProblems` names that pattern. The root is the repo, not one of its workspaces.
- New `getWorkspaceSrcDirpath(workspace, from?)` and `getWorkspaceSrcDirpaths`: the src folder of a workspace, which everything that needs it asks. New `getWorkspaceBuildDirpath`: the folder a workspace is built in.
- New, beside `LibBuiltFile`: `AppBuiltFile` (the bundle, its source map and the bin of a built app), `BuiltPackageFile` (package.json and README.md of every build) and `WorkspaceBuildFile` (the files of a workspace that a build reads).
- New `getYarnCommand`: how yarn is started, which `runYarn` uses. `runYarn` always starts it through cross-spawn.
- Fixed: `getMissingDependencyCommands` added a workspace with no scope that is imported by a subpath (`plain/sub`) under the name `plain/sub`.
- `getLibBundleExternals` no longer leaves out `type-fest` and the `@types/` packages by their names. It changed no build: they are devDependencies wherever they are used.

For `@bemoje/devkit`:

- `platform-check` is the strict check of the config: it fails on every problem in the `devkit` field of a workspace's package.json and in the `workspaces` patterns, and names each.
- `changeset status` and `build-app` print such a problem as a warning and go on.
- `fix-missing-dependencies` adds a workspace with no scope that is imported by a subpath under its own name.
