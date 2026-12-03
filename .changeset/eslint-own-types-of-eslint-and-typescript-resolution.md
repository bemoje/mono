---
'@bemoje/eslint': major
---

- The plugin and its config entries are typed with ESLint's own types: `bemojePlugin` and what `eslintPluginBemoje()` returns are an `ESLint.Plugin`, and `enforceNoBlankLineBetweenCommentAndDeclaration`, `enforceNoIndexImports` and `enforceSplitImports` are a `Linter.Config`. The package's own copies of those types are gone: `RuleForEslint`, `PluginForEslint`, `ConfigForEslint`, the helper `ruleForEslint` and the subpath `@bemoje/eslint/ruleForEslint` are removed. With ESLint 8, which ships no types, `@types/eslint` is needed for them.
- `no-index-imports` follows a re-export as TypeScript resolves it: `export * from './x.js'` finds `x.ts`, and `./x.mjs` finds `x.mts`. In a project that writes its imports that way the rule said nothing for those names, and now reports them. Three rare cases changed with it: a path with no extension no longer finds a file that is there only as `.mts`, `.cts`, `.mjs` or `.cjs`; where both `x.ts` and `x.js` are there, `./x.js` leads to `x.ts`; and a path written as `./x.d.ts` is not followed.
- `no-index-imports` notices a file that appears where a re-export pointed and found nothing. In a long-lived ESLint process, as in an editor, it only noticed once another file changed.
