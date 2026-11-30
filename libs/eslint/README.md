# @bemoje/eslint

Custom ESLint plugin and rule utilities for consistent code style in TypeScript projects.

[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue)](https://www.typescriptlang.org/) [![Module](https://img.shields.io/badge/Module-ESM-yellow)](https://nodejs.org/api/esm.html)

## Exports

<!-- EXPORTS_START -->

- [**bemojePlugin**](./src/lib/bemojePlugin.ts): The one plugin object that every ready-made config entry of this package registers, under the name `bemoje`. ESLint accepts the same plugin name in several config entries only when it is the same object each time, so the entries share this one. A rule's full name is `bemoje/<rule>`, for an `eslint-disable` comment.
- [**createRule**](./src/lib/createRule.ts): Helper to create an ESLint rule with a consistent format.
- [**enforceNoBlankLineBetweenCommentAndDeclaration**](./src/configs/enforceNoBlankLineBetweenCommentAndDeclaration.ts): A ready-made ESLint flat config entry that turns the rule `no-blank-line-between-comment-and-declaration` on as an error: a block comment over several lines has no blank line between it and the code right after it. Put it in the list a config file exports, with no plugin to register and no rule name to type.
- [**enforceSplitImports**](./src/configs/enforceSplitImports.ts): A ready-made ESLint flat config entry that turns the rule `split-imports` on as an error: one import declaration per imported name. Put it in the list a config file exports, with no plugin to register and no rule name to type.
- [**eslintPluginBemoje**](./src/lib/eslintPluginBemoje.ts): ESLint plugin for Bemoje projects.
- [**noBlankLineBetweenCommentAndDeclaration**](./src/rules/noBlankLineBetweenCommentAndDeclaration.ts): Enforce no blank lines between block comments and the next declaration. A file's header, the comment that nothing comes before, is left alone.
- [**ruleForEslint**](./src/lib/ruleForEslint.ts): A rule written with typescript-eslint, as the type ESLint's config asks for. The one cast of this package: the two rule types differ only in the node types their listeners name (a listener of typescript-eslint takes its own node types, and in 8.57 its catch-all listener takes `never`), never in what runs.
- [**splitImports**](./src/rules/splitImports.ts): Require one import declaration per imported name: `import { a, b } from 'mod'` becomes two declarations.

<!-- EXPORTS_END -->

## Installation

```bash
npm install --save-dev @bemoje/eslint
```

## Features

- Custom ESLint plugin with a recommended config
- Auto-fixable rules for consistent whitespace formatting
- Built on `@typescript-eslint/utils` for TypeScript-aware linting
- ESM flat config compatible

## Usage

### One rule at a time

Each rule has a ready-made config entry. Import the ones you want and put them in the list: there is no plugin to register and no rule name to type.

```js
// eslint.config.mjs
import { enforceNoBlankLineBetweenCommentAndDeclaration } from '@bemoje/eslint'
import { enforceSplitImports } from '@bemoje/eslint'

export default [enforceSplitImports, enforceNoBlankLineBetweenCommentAndDeclaration]
```

The entries fit ESLint's own config type, so a typed `eslint.config.ts` (`const config: Linter.Config[] = [...]`) takes them with no cast.

A rule's full name, for an `eslint-disable` comment, is `bemoje/<rule>`: `bemoje/split-imports`, `bemoje/no-blank-line-between-comment-and-declaration`.

### Plugin Setup (Flat Config)

```js
// eslint.config.mjs
import { eslintPluginBemoje } from '@bemoje/eslint'

export default [
  {
    plugins: { 'eslint-plugin-bemoje': eslintPluginBemoje() },
    rules: { 'eslint-plugin-bemoje/no-blank-line-between-comment-and-declaration': 'error' },
  },
]
```

### Using the Recommended Config

```js
import { eslintPluginBemoje } from '@bemoje/eslint'

const plugin = eslintPluginBemoje()
const { plugins, rules } = plugin.configs.recommended

export default [{ plugins, rules }]
```

## Rules

### no-blank-line-between-comment-and-declaration

Enforces that there are no blank lines between a block comment (JSDoc or multi-line) and the declaration it documents. Auto-fixable.

**Incorrect:**

```ts
/**
 * Adds two numbers.
 */

export function add(a: number, b: number) {
  return a + b
}
```

**Correct:**

```ts
/**
 * Adds two numbers.
 */
export function add(a: number, b: number) {
  return a + b
}
```

Single-line block comments and line comments between the block comment and the declaration are ignored.

A file's header is left alone: the block comment that nothing comes before (a shebang line aside) is about the file, so it keeps the blank line after it.
