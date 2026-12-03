---
'@bemoje/monorepo': major
'@bemoje/devkit': patch
---

`Workspace` is a class: `Workspace.read(dirpath, root?)` (undefined for a package.json without a name) or `new Workspace({ path, root, packageJson })`. Getters read no file; `files()` and `sourceFiles()` read the disk at each call. Every path it gives is from the repo root; `root` is absolute, and `ws.absolute(path)` makes a path absolute.

**Removed**, each replaced by a member:

- `readWorkspace(dir, root)`: `Workspace.read(dir, root)`
- `getWorkspaceKind(ws)`: `ws.kind`
- `getWorkspaceSrcDirpath`, `getWorkspaceExamplesDirpath`, `getWorkspacePackageJsonPath`, `getWorkspaceBuildDirpath`, `getWorkspaceDistDirpath`, `getWorkspaceEntryPoint`: `ws.srcDir`, `ws.examplesDir`, `ws.packageJsonPath`, `ws.buildDir`, `ws.distDir`, `ws.entryPoint`
- `ws.relativePath`: `ws.path` (it was absolute)
- `getDevkitSettings(ws)`, `getLibPlatform(ws)`, `getAppBuildOptions(ws)`: `ws.devkitSettings`, `ws.platform`, `ws.buildOptions`
- `getWorkspaceFiles(ws)`, `getWorkspaceSourceFiles(ws)`: `ws.files()`, `ws.sourceFiles()`, paths from the repo root

New: `ws.isPrivate`; `TS_EXTENSIONS`, `JS_EXTENSIONS` and `braceOfExtnames`. `moveWorkspaceBuild` resolves with, and `getWorkspaceSrcDirpaths` returns, paths from the repo root.
