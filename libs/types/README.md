# @bemoje/types

A collection of utility types that extend TypeScript's standard library to help express more complex constraints, map advanced types, infer deep types, and manipulate functions and structures.

[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue)](https://www.typescriptlang.org/) [![Module](https://img.shields.io/badge/Module-ESM-yellow)](https://nodejs.org/api/esm.html)

## Exports

<!-- EXPORTS_START generated, overwritten -->

Types:

- [**AllKeys**](./src/types/AllKeys.ts): An array of the keys that any object of an array has, as `Object.keys` gives them: a number key as its string, no symbol key. `string[]` where no key is known, as for `[]`.
- [**Char**](./src/types/Char.ts): A string of one character: of a union, the members that are one. A string that is no literal stays as it is.
- [**CommonKeys**](./src/types/CommonKeys.ts): An array of the keys that every object of an array has, as `Object.keys` gives them: a number key as its string, no symbol key. An optional key counts, but not one that can only be `undefined`: TypeScript adds such a key to an object of an array literal that lacks it. `string[]` where no common key is known, as for `[]`.
- [**Comparator**](./src/types/Comparator.ts): Compares two values for `Array.prototype.sort`: below 0 puts `a` first, above 0 `b`.
- [**NestedArray**](./src/types/NestedArray.ts): An array of values and of such arrays, to any depth.
- [**NestedRecord**](./src/types/NestedRecord.ts): An object of values and of such objects, to any depth. An array and any other iterable is none, but may be a value.
- [**NotUndefined**](./src/types/NotUndefined.ts): Any value but `undefined`: `null` too. Refuses what may be `undefined`, as `unknown` and `void`.
- [**ObjectEntry**](./src/types/ObjectEntry.ts): A pair that `Object.entries` gives: a number key as its string, no symbol key, each key with the value it has, so that the key narrows the value. Of a union, the pairs of each member.
- [**ObjectKey**](./src/types/ObjectKey.ts): A key that `Object.keys` gives: a number key as its string, no symbol key. Of a union, the keys of each member.
- [**ObjectValue**](./src/types/ObjectValue.ts): A value that `Object.values` gives: that of a number key too, not that of a symbol key. Of a union, the values of each member.
- [**OmitValues**](./src/types/OmitValues.ts): A copy of an object without the properties whose value is one of `V`, as `omitValues` of `@bemoje/object` makes it: a key whose value may be one of them is optional, any other key stays as it is. A symbol key is left out. A record stays a record, as any key of it may be missing already.
- [**ParametersWithout**](./src/types/ParametersWithout.ts): The parameters of a function without those at the given indices, a union in any order.
- [**RemoveArgument**](./src/types/RemoveArgument.ts): A function without the parameters at the given indices, a union in any order. A `this` parameter stays.
- [**RemoveArrayElements**](./src/types/RemoveArrayElements.ts): A tuple without the elements at the given indices, a union in any order. An optional and a rest element stay so, and an index that is not there removes nothing. One that falls where a rest element has others after it gives an array of any of them, as which one it removes is not known.
- [**ReturnsPromise**](./src/types/ReturnsPromise.ts): Whether a function returns a promise: `boolean` where it may, as for a result of `any`, `unknown` or a union with a promise in it, and `false` for one that never returns. A type cannot tell whether the function is `async`.
- [**StringOfLength**](./src/types/StringOfLength.ts): A string of the given length: of a union, the members that have it. A string that is no literal, as `string` or `` `a${string}` ``, stays as it is: its length is not known.

<!-- EXPORTS_END -->
