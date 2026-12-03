---
'@bemoje/queue': major
---

Every export is declared in a file of its own, named as the export: a value in `src/<name>.ts`, a type in `src/types/<Name>.ts`. The index exports each one by name.

- **Removed:** the subpath `@bemoje/queue/types`. Each of its types has a subpath of its own: `import type { TaskDefinition } from '@bemoje/queue/TaskDefinition'`. Importing from `@bemoje/queue` is as before.
