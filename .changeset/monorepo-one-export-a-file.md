---
'@bemoje/monorepo': major
'@bemoje/devkit': patch
---

Every export of `@bemoje/monorepo` is declared in a file of its own, named as the export: a value in `src/<name>.ts`, a type in `src/types/<Name>.ts`. So the types that were declared beside a function have subpaths of their own (`import type { ChangesetStatus } from '@bemoje/monorepo/ChangesetStatus'`), and the index exports each one by name. **Removed:** the subpath `@bemoje/monorepo/SemanticExtnamePrefixes`, a file internal to the package that no index exported.
