# @bemoje/devkit

## 5.2.0

### Minor Changes

- 3dfecf8: The dependencies are upgraded to their latest versions, and the package is built with tsup, as the libraries are. What the command does is unchanged.

  - `@bemoje/devkit` and `linkedin-resume` now need Node 22.12 or newer: `execa` 10, `commander` 15 and `puppeteer` 25 do.
  - `linkedin-resume` and `pkg-runner` no longer install `esbuild`, and `pkg-runner` no longer installs `upath`: they were listed as dependencies but only used to build the package. `ansi-colors` is now part of the bundle of `linkedin-resume`, not installed next to it.

## 5.1.6

### Patch Changes

- 57dc2d8: The `tsup.config.mjs` that the template of a new lib writes imports `scripts/parseBarrelExportIndexFile.ts`: the helper is a TypeScript file now, where it was `parseBarrelExportIndexFile.mjs`.

## 5.1.5

### Patch Changes

- 551acf1: `build-readme` now also formats the `README.md` of every app, and no longer prints the output of the formatter.
- 551acf1: The package now includes a source map, and the command turns source maps on when it starts: the stack trace of an error names the line in the TypeScript source.

## 5.1.4

### Patch Changes

- 2b436e2: formatting

## 5.1.3

### Patch Changes

- ebad3dd: Use local workspace map dep

## 5.1.2

### Patch Changes

- Build pipeline performance

## 5.1.1

### Patch Changes

- fix build pipeline

## 5.0.0

### Major Changes

- e3937a4: This is the initial major release batch for the @bemoje/mono workspace.
  - **Build & CI Overhaul:** Introduced hash-based build caching, updated Turbo configurations, integrated Publint / @arethetypeswrong/cli into the build pipeline, and refined test-coverage workflows.
  - **CLI Framework:** Major refactoring of `@mono/cli` providing unified API, robust hooks, validation, and subcommands. Updated `devkit` inner CLI to utilize the new toolset.
  - **Utilities & Libraries Update:** Migrated several utilities to `es-toolkit`, expanded typescript utilities (`AllKeys`, `CommonKeys`), added new async dependency queues, and expanded `@mono/monorepo` functionality.
  - **Code Quality:** Enforced stricter ESLint configurations, introduced `eslint-plugin-unicorn`, configured import splitting rules, and added pre-commit hooks via `lint-staged`.
  - **Apps:** Major updates to `linkedin-resume` introducing Markdown resume generation formats and interactive login flows. Implemented interactive clack prompts in `pkg-runner`.
