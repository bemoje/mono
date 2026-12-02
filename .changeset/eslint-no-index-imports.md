---
'@bemoje/eslint': minor
---

New rule `no-index-imports` (full name `bemoje/no-index-imports`, auto-fixable): a name imported from a workspace package comes from the subpath of the file that exports it, not from the package's index, so that one file is loaded and not every file of the package. `import { filterObject } from '@bemoje/object'` becomes `import { filterObject } from '@bemoje/object/filterObject'`. The subpaths are the `exports` of the package's package.json that point at one file; installed packages are left alone. Turn it on with the ready-made config entry `enforceNoIndexImports`, or with `'bemoje/no-index-imports': 'error'` where the plugin is registered. The `recommended` config of `eslintPluginBemoje()` now includes it.
