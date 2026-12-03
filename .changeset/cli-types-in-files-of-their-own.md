---
'@bemoje/cli': major
---

Every export is declared in a file of its own, named as the export: a value in `src/<name>.ts`, a type in `src/types/<Name>.ts`. The index exports each one by name.

- **Removed:** the subpath `@bemoje/cli/types`. Each of its types has a subpath of its own: `import type { ActionHandler } from '@bemoje/cli/ActionHandler'`. Importing from `@bemoje/cli` is as before.
- **Removed:** the type `Logger`. It was the same interface as the one of `@bemoje/node`, and an export name is now unique across the packages: `import type { Logger } from '@bemoje/node/Logger'`.
- **Removed:** the subpath `@bemoje/cli/helpers`, a second index of five functions that each have a subpath of their own (`@bemoje/cli/parseOptionFlags` and so on).
