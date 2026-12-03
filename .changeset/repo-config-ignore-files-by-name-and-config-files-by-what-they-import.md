---
'@bemoje/monorepo': major
'@bemoje/devkit': minor
---

For `@bemoje/monorepo`:

- **An ignore file is a config file of its tool** (`git: ['.gitattributes', '.gitignore']`), and a tool names the ignore files it honours by file name: `ignoredBy: ['.gitignore']`. A name that is no root config file does not compile, and is a problem of the config. `RepoConfig` and `defineRepoConfig` have a second type parameter for the names of the root files.
- **A config file that is code decides a tool's result together with every file of the repo it imports, which the import graph finds.** Nothing has to declare it. `createDependencyGraph` has the option `includeConfigs`. It leaves out the build folders (`dist`, `.dist`), no longer `dist|coverage`.
- **The readers of the repo config never throw over what it says:** `findRepoConfig` and `loadRepoConfig` return `{ config, problems }`, `readIgnoreFileGlobs(root, file)` and `parseReadsComments(code, file)` return `{ globs, problems }`. New `parseRepoConfig`: an unknown key is left out, a wrong value gets its default, each with a problem. `loadRepoConfig` still throws where there is no repo.config.ts at all.
- **`semanticExtnamePrefixes` is partial:** a prefix with no description is not in the table. `SemanticExtnamePrefix.examples` is renamed to `example`: an example file is `*.example.*`, and `examples` is only the name of the folder in the root of a workspace (new `getWorkspaceExamplesDirpath`).
- `readWorkspace` returns undefined for a workspace whose package.json has no name, and `getWorkspaces` leaves it out. `getWorkspaceProblems` names such a workspace too.
- New `RepoRootFile`, `RepoFolder`, `WorkspaceFolder`, `WorkspaceEntryFile` and `getWorkspacePackageJsonPath`: the names of the files and folders of a repo and of a workspace, each defined once. `createLibIndexFiles` no longer leaves out a folder named `old` or `examples` in src.
- New `isTypesPackageName`. `summarizeDependencies`, `getImportsRecursively` and `getWorkspaceDependencies` say whether a package is imported for its types only (`typeOnly`), and `getMissingDependencyCommands` makes such a package a devDependency by that fact, no longer by the names `type-fest` and `@types/`.
- **Removed, since nothing used them:** `getAllWorkspacePackageJsonPaths`, `getAllWorkspacePackageJsons`, `getAllWorkspacePackageNames`, `getLibDirnames`, `getWorkspaceDependencyProblems`, `resolveModuleImportPath`, `semverVersionBump`, `getTsconfigPaths` and `getWorkspaceTestFiles`.

For `@bemoje/devkit`:

- `run` runs a tool again when a file that the tool's config imports has changed: a rule of the repo's own ESLint plugin, or a helper that eslint.config.ts imports. The record of the runs has a new format, so the first run after the update runs every task once.
- `run`, `repo`, `config`, `create-libs-workspace`, `build-readme` and `fix-vitest-imports` print a problem of repo.config.ts, of .gitignore or of a `// @reads` line as a warning and go on. `platform-check` fails on each of them, on a missing repo.config.ts, and on a workspace with no name.
- `repo` prints the ignore files by the tools that honour them, and what .gitignore leaves out. Its JSON has `problems`.
- `build-readme` formats the README of every workspace, wherever the workspace is. `clear-node-modules` finds the `node_modules` and `dist` folders from the workspaces patterns.
- `fix-missing-dependencies` adds a package as a devDependency when it is imported for its types only. `type-fest` imported as a value now goes to `dependencies`.
- `lines-of-code` counts as examples the `examples` folder in the root of a workspace and the `.example.` and `.benchmark.` files.
- `build-lib` prints the line for a version that is already published in green, as `build-app` does.
