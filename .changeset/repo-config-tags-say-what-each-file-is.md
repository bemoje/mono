---
'@bemoje/monorepo': major
'@bemoje/devkit': minor
---

`repo.config.ts` says what each file of the repo is with tags, and the tools name tags where they wrote globs.

- A `tags` section replaces `configFiles` and `semanticExtnamePrefixes`. A tag is a glob, a list of globs, or `{ files, any, all, not, what }`. A list is read in order as a .gitignore is: a later glob decides over an earlier one, and a glob with `!` in front takes a path out again. In a glob, `<workspace>`, `<lib>` and `<app>` stand for the folders of the workspaces.
- A tool names tags: `files: ['code', '!ignored']` and `configuredBy: ['eslint', 'typescript']`. `ignoredBy` is gone: what .gitignore leaves out is the tag `ignored`. vitest's `tests` and `coverage` are queries too, and no longer `{ include, exclude }`.
- devkit provides `ignored`, `root`, `workspace`, `lib`, `app`, `private` and `published` to every repo (`RepoProvidedTag`), made from the .gitignore of the root and the package.json files.
- A repo.config.ts of the old shape gives one problem for each old key, and the command goes on with the defaults.
- `@bemoje/monorepo`: `getRepoTags`, `getRepoFileProblems`, `listRepoFiles` and `RepoProvidedTag` are new. `getConfigFileNamesByKey` and `getRepoConfigFiles` are removed: ask the files of a tag instead. `RepoConfig` and `RepoToolFiles` take the names of the tags as their type parameter, and `RepoVitestGlobs` is removed.
- `dk repo` prints the tags with the number of files each has. `dk repo tags <file...>` prints the tags of each file, and `dk repo files <query...>` the files a query selects (`ts !test lib`, `source+config` for either).
- `platform-check` fails for a file in git that has the tag `temp`, for a file in git that has no tag, and for a tag of config files that names a file which is not there and which git does not ignore.
- The README has a table of the tags (`build-readme`).
