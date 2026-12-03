---
'@bemoje/prompt': major
---

Every export is declared in a file of its own, named as the export: a value in `src/<name>.ts`, a type in `src/types/<Name>.ts`. The index exports each one by name.

- **Removed:** the subpaths `@bemoje/prompt/PromptTypes`, `@bemoje/prompt/types` and `@bemoje/prompt/common`. Each type and function of theirs has a subpath of its own: `import type { TStyle } from '@bemoje/prompt/TStyle'`. Importing from `@bemoje/prompt` is as before.
- **Renamed:** the function `searchPrompt` is `runSearchPrompt`. It differed from the class `SearchPrompt` by case alone, which no two files of one folder can do on Windows and macOS. `prompt.search()` and `SearchPrompt` are as before.
- **Removed:** the re-exports of the `Locale*` types of `@bemoje/types` (`LocalesMonths`, `LocalesWeeks`, `LocaleMonthNames` and the other five). An export name is now unique across the packages: import them from `@bemoje/types`.
