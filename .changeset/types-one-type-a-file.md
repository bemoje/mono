---
'@bemoje/types': major
---

Every type is declared in a file of its own, named as the type, in `src/types/`. The index exports each one by name.

- **Removed:** the subpath `@bemoje/types/Locale`. Each of its eight types has a subpath of its own (`@bemoje/types/LocalesMonths`, `@bemoje/types/LocaleWeekDayNames` and so on), and so has every type that was declared beside another one: `StrictlyDeepArray`, `StrictlyDeepObject`, `IsDeepEqual`, `IsStrictEqual`, `StrictEquals`, `MapKeys`, `PredicateFnUnstrict`, and the validator types (`SyncValidator`, `AsyncValidator`, `ValidatorResult` and the other six). Importing from `@bemoje/types` is as before.
