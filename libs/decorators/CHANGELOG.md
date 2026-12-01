# @bemoje/decorators

## 2.1.0

### Minor Changes

- 3dfecf8: The dependencies are upgraded to their latest versions, some of them by a major version, and that raises what the package needs:

  - `@bemoje/cli`, `@bemoje/date` and `@bemoje/decorators` use `enhanced-ms` 5, which is an ES module only. Loaded with `import` nothing changes. Loaded with `require()`, the package now needs Node 22.12 or newer, the first version in which `require()` loads an ES module.
  - `@bemoje/monorepo` uses `typescript` 6 (it was 5), `glob` 15 and `upath` 3.

  No change in the API. A duration that cannot be parsed, given to `lazyProp`, `memoizeSync` or `memoizeAsync`, counts as 0 as before.

## 2.0.3

### Patch Changes

- 551acf1: The package now includes source maps (`index.js.map` and `index.cjs.map`) that hold the TypeScript source. A debugger shows that source, and with `node --enable-source-maps` the stack trace of an error names the line in it.

## 2.0.2

### Patch Changes

- deps
- ebad3dd: Use local workspace map dep

## 2.0.1

### Patch Changes

- fix build pipeline
- d7a97e3: Rebuilt with the current versions of the libraries that are bundled into it. Its own code changed in style at most: no change in its own behaviour or API.

## 2.0.0

### Major Changes

- e3937a4: This is the initial major release batch for the @bemoje/mono workspace.
  - **Build & CI Overhaul:** Introduced hash-based build caching, updated Turbo configurations, integrated Publint / @arethetypeswrong/cli into the build pipeline, and refined test-coverage workflows.
  - **CLI Framework:** Major refactoring of `@mono/cli` providing unified API, robust hooks, validation, and subcommands. Updated `devkit` inner CLI to utilize the new toolset.
  - **Utilities & Libraries Update:** Migrated several utilities to `es-toolkit`, expanded typescript utilities (`AllKeys`, `CommonKeys`), added new async dependency queues, and expanded `@mono/monorepo` functionality.
  - **Code Quality:** Enforced stricter ESLint configurations, introduced `eslint-plugin-unicorn`, configured import splitting rules, and added pre-commit hooks via `lint-staged`.
  - **Apps:** Major updates to `linkedin-resume` introducing Markdown resume generation formats and interactive login flows. Implemented interactive clack prompts in `pkg-runner`.
