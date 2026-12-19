---
'@bemoje/eslint': major
---

One plugin, and a recommended config of three rules.

- `eslintPluginBemoje()` and its type `EslintPluginBemoje` are removed. Register `bemojePlugin` under the name `bemoje` instead: `plugins: { bemoje: bemojePlugin }`.
- A rule is `bemoje/<rule>` everywhere, no longer `eslint-plugin-bemoje/<rule>`. Change it in `eslint-disable` comments too.
- `configs.recommended` is now the export `bemojeRecommended`, a flat config entry: `export default [bemojeRecommended]`. It holds `no-blank-line-between-comment-and-declaration` and `no-self-imports` as errors and `no-bare-rethrow` as a warning. `split-imports` and `no-index-imports` are no longer in it: add `enforceSplitImports` or `enforceNoIndexImports` for them.
- `bemojePlugin.meta.version` is the version of the package (it was a fixed `2.1.2` on the removed plugin).
