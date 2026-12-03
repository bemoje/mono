---
'@bemoje/node': major
---

Every export is declared in a file of its own, named as the export: a value in `src/<name>.ts`, a type in `src/types/<Name>.ts`. The index exports each one by name.

- **Renamed:** the function `prompt` is `promptInput`, and its subpath `@bemoje/node/promptInput`. An export name is now unique across the packages, and `@bemoje/prompt` exports a `prompt` too.
- The types `Logger`, `RunProgramOptions`, `RunProgramSyncOptions` and `ProgramResult` have subpaths of their own: `import type { Logger } from '@bemoje/node/Logger'`.
