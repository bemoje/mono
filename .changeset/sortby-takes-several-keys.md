---
'@bemoje/iter': major
---

`sortBy` and `sortByAsync` compare what the selector gives by its string, as `toSorted` does with no comparator, unless told how. They compared numbers, bigints and Dates by value before: say `numeric` to keep that, `sortBy(people, { by: (p) => p.age, numeric: true })` and `sortByAsync(people, rank, { numeric: true })`. A selector may now give anything that has a string, a boolean or `undefined` too; `undefined` comes last.

`sortBy` and `sortBy.iterable` take several keys: `sortBy(people, 'name', { by: 'age', numeric: true })` orders by name, then by age where the names are the same. A key is a selector or the name of a property of the value, alone or as `by` of `{ by, descending, numeric, natural, locale }`: `natural` puts 'file2' before 'file10', `locale` compares strings as that locale does, `descending` turns the order of the key around. `sortByAsync`, `sortByAsync.iterable` and `sortBy.asyncIterable` take the same order in their options.
