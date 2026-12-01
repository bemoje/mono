# @bemoje/eslint

## 2.2.0

### Minor Changes

- 3dfecf8: TypeScript 6.0 is accepted as a peer dependency: the range is now `>=4.8.4 <6.1.0`, which is what `@typescript-eslint/utils` 8.74 supports.

## 2.1.8

### Patch Changes

- 551acf1: The package now includes source maps (`index.js.map` and `index.cjs.map`) that hold the TypeScript source. A debugger shows that source, and with `node --enable-source-maps` the stack trace of an error names the line in it.

## 2.1.7

### Patch Changes

- fix build pipeline

## 2.1.6

### Patch Changes

- Declared `eslint` and `typescript` as peer dependencies. The published package left them out, so a package manager warned on every install that it does not provide what `@typescript-eslint/utils` asks for.

## 2.1.2

### Patch Changes

- `no-blank-line-between-comment-and-declaration`: a file's header is left alone. The block comment that nothing comes before (a shebang line aside) is about the file, not about the first declaration, so a blank line after it is no longer reported or removed. Before, the fix glued the header onto the first declaration, and an editor then showed the file's header as that declaration's documentation.

## 2.1.1

### Patch Changes

- Everything this package offers for a config now fits ESLint's own config type, so a typed `eslint.config.ts` (`const config: Linter.Config[] = [...]`) takes it with no cast: `enforceSplitImports`, `enforceNoBlankLineBetweenCommentAndDeclaration`, `bemojePlugin` and what `eslintPluginBemoje()` returns. Before, each was a type error there, because a rule typed by typescript-eslint does not fit ESLint's rule type.
- `eslintPluginBemoje().configs.recommended` is now a config that works: its `rules` turn every rule on (`'eslint-plugin-bemoje/<rule>': 'error'`). It held the rule objects themselves, which ESLint refuses as a config.

## 2.1.0

### Minor Changes

- A ready-made config entry per rule: `enforceSplitImports` and `enforceNoBlankLineBetweenCommentAndDeclaration`. Import one and put it in the list a config exports, with no plugin to register and no rule name to type. They share the plugin object `bemojePlugin`, under the name `bemoje`. `eslintPluginBemoje()` is unchanged.

### Patch Changes

- `split-imports`: a name with a `type` modifier inside the braces (`import { type A, b }`) became a default import (`import type A`); it now keeps its braces. An import named `type` is no longer taken for a type import. The module path keeps its quotes, a missing semicolon stays missing, and import attributes are kept. A declaration with a comment inside its braces is reported but not fixed, so the comment is not lost.
- `no-blank-line-between-comment-and-declaration`: only the comment right before the code is judged, so a file header followed by a blank line and another comment is no longer reported. The error is shown where the gap is, not on the first line of the file. The fix works with Windows line endings and with a blank line that holds spaces, and removes only the gap it reported.

## 2.0.0

### Major Changes

- e3937a4: This is the initial major release batch for the @bemoje/mono workspace.
  - **Build & CI Overhaul:** Introduced hash-based build caching, updated Turbo configurations, integrated Publint / @arethetypeswrong/cli into the build pipeline, and refined test-coverage workflows.
  - **CLI Framework:** Major refactoring of `@mono/cli` providing unified API, robust hooks, validation, and subcommands. Updated `devkit` inner CLI to utilize the new toolset.
  - **Utilities & Libraries Update:** Migrated several utilities to `es-toolkit`, expanded typescript utilities (`AllKeys`, `CommonKeys`), added new async dependency queues, and expanded `@mono/monorepo` functionality.
  - **Code Quality:** Enforced stricter ESLint configurations, introduced `eslint-plugin-unicorn`, configured import splitting rules, and added pre-commit hooks via `lint-staged`.
  - **Apps:** Major updates to `linkedin-resume` introducing Markdown resume generation formats and interactive login flows. Implemented interactive clack prompts in `pkg-runner`.
