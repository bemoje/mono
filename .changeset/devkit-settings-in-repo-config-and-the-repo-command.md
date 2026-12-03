---
'@bemoje/devkit': major
'@bemoje/monorepo': minor
---

For `@bemoje/devkit`:

- devkit's own settings are the `devkit` part of the `repo.config.ts` in the root of the repo: `devkit: { templates: { files: {...}, commands: {...} } }`. **`devkit.config.json` is not read any more**, and no command writes one: where the root still has it, devkit says in one line where its settings go, and uses the built-in ones. Move the `templates` of that file into `repo.config.ts` as they are, and delete it and `devkit.config.schema.json`.
- A template that the config names takes the place of the built-in one, whole. One that it leaves out is the built-in one, so a config only names what differs.
- New command `repo`: prints what `repo.config.ts` declares and what follows from it, as the tasks of `run` have it: every config file by what it configures, the workspaces with their kind, what the ignore files leave out, and for each tool how many files it works on and how many decide its result. `--files` lists the files, `--json` prints all of it as JSON.
- `build-readme` fills three more placeholders of the root template: `<!-- APPS_LIST -->` (the apps with their description), `<!-- CONFIG_FILES_TABLE -->` (the config files of repo.config.ts) and `<!-- WORKSPACES_TABLE -->` (the patterns of `workspaces` with the workspaces each one matches).
- `create-libs-workspace --dryRun` prints the content of each file it would write.

For `@bemoje/monorepo`:

- `RepoConfig` has an optional `devkit` part (`DevkitConfig`, `DevkitFileTemplates`, `DevkitCommandTemplates`).
- New `findRepoConfig(root)`: the repo.config.ts of a root, or undefined where there is none. New `getRepoConfigFilepath(root)`, and `getConfigFileNamesByKey(config)`: the names of the config files by what they configure, those of the root and those of a workspace.
- `getConfigFileNames` gives the same names in another order.
