---
'@bemoje/object': minor
'@bemoje/iter': major
---

There is one `filterObject`, in `@bemoje/object`. An export name is now unique across the packages, and both had one.

- `@bemoje/object`: `filterObject` narrows the result when the predicate is a type guard: `filterObject(obj, (value): value is string => typeof value === 'string')` returns `Partial<Record<keyof T, string>>`. A predicate that returns a boolean gives what it gave before.
- `@bemoje/iter`: **removed** `filterObject` and the subpath `@bemoje/iter/filterObject`. Import it from `@bemoje/object/filterObject`: its predicate takes `(value, key, obj)`.
