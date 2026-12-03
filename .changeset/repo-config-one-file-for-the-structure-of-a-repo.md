---
'@bemoje/monorepo': major
'@bemoje/devkit': minor
---

For `@bemoje/monorepo`:

- New `defineRepoConfig`, with the type `RepoConfig`: the `repo.config.ts` in the root of a repo, which says what no file of a tool's own says: the config files by tool (an ignore file is one of its tool's), what each semantic extname prefix means, and for each tool the files it works on and the ignore files it honours. `loadRepoConfig(root)` loads it, `getConfigFileNamesByKey(config)` gives the names of the config files by what they configure, and `getRepoConfigFiles(root, config)` their paths, those of a workspace for every workspace.
- New `readIgnoreFileGlobs(root, file)`: the patterns of a file written as .gitignore is, as globs, read as ESLint reads them. New `parseReadsComments(code, file)`: the globs of the `// @reads` lines at the top of a test file, for a test that reads files it does not import.
- `SemanticExtnamePrefix` has `spec` and `config`, and no `wip` any more: a file that used `.wip.` is a `.temp.` file. A `.spec.` file is a test as a `.test.` file is (`TestExtnamePrefixes`): `isTestFile` and the `includeTests` option of `createDependencyGraph` take both.
- `SemanticExtnamePrefixDescriptions` is removed: what a prefix means is in the repo.config.ts of the repo.

For `@bemoje/devkit`:

- The tasks of `run` take what they know of the repo from the `repo.config.ts` in its root, and `run` says in one line that it needs one where there is none. What git leaves out is read from .gitignore.
- A test says what it reads without importing it in `// @reads <glob>` lines at its top, and the test task runs it again when one of those files changes.
- `build-readme` writes the table of the semantic extname prefixes from repo.config.ts.
