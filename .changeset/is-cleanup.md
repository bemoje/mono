---
'@bemoje/is': major
---

- `isChar` is gone: use `string.length === 1`. As a guard it left a string that is no character as `never`.
- `isDigit` takes any string, and narrows it to `'0' | '1' | ... | '9'`.
- `isClass` and `isConstructor` narrow to a class that can be constructed: `isClass(value) ? new value() : undefined` compiles. `isNamedFunction` narrows to a function that can be called, whose result is `unknown`.
- New types `Validator` and `ValidatorResult`, which come from `@bemoje/types`. A validator takes one input, and may return a boolean or a reason, or a promise of it or not: a function that returned `boolean | string` was refused. `undefined` fails, as it did.
- `ensureThat` with a validator that returns `any` is typed as the value, no longer as a promise, and with one that may return a promise or not as either.
- The package no longer depends on `@bemoje/types`.
