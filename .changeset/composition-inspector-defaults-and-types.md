---
'@bemoje/composition': major
---

Every export is declared in a file of its own, named as the export: a value in `src/<name>.ts`, a type in `src/types/<Name>.ts`. The index exports each one by name.

- **Removed:** `ignoreValuesDefaults`, `inspectDefaults` and `inspectorDefaults`, which are now inside `Inspector`, and the subpaths `@bemoje/composition/InspectorTypes` and `@bemoje/composition/types`.
- The types of those two files have subpaths of their own: `ClassInspectorMixin`, `IgnoreValueFilter`, `IgnoreValuesOptions`, `InspectFilter`, `InspectorOptions`, `InspectorTarget`, `ParentingTarget` and `ParentingTargetConstructor` (`import type { InspectorOptions } from '@bemoje/composition/InspectorOptions'`).
