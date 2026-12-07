---
'@bemoje/devkit': major
'@bemoje/monorepo': minor
---

For `@bemoje/devkit`:

- **`devkit.config.json` is not read any more**, and no command writes one: delete it and `devkit.config.schema.json`. Its templates are gone with it. `create-libs-workspace` writes the files of a new lib as devkit has them, and the tsup config it writes spreads `tsup.config.base.mjs` of the root. The editor of `config` is `programs.editor` of `repo.config.ts`.
- New command `repo`: prints what `repo.config.ts` declares and what follows from it, as the tasks of `run` have it: every config file by what it configures, the workspaces with their kind, what the ignore files leave out, and for each tool how many files it works on and how many decide its result. `--files` lists the files, `--json` prints all of it as JSON.
- `build-readme` fills three more placeholders of the root template: `<!-- APPS_LIST -->` (the apps with their description), `<!-- CONFIG_FILES_TABLE -->` (the config files of repo.config.ts) and `<!-- WORKSPACES_TABLE -->` (the patterns of `workspaces` with the workspaces each one matches).
- `create-libs-workspace --dryRun` prints the content of each file it would write.

For `@bemoje/monorepo`:

- New `findRepoConfig(root)`: the repo.config.ts of a root where there is one, with the problems found in it. New `getRepoConfigFilepath(root)`, and `getConfigFileNamesByKey(config)`: the names of the config files by what they configure, those of the root and those of a workspace.
