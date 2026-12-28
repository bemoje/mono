---
'@bemoje/types': major
---

- `StringKeyOf` is `ObjectKey`: a key that `Object.keys` gives. A number key is there as its string; it was left out. It gives the keys of each member of a union.
- New `ObjectValue`: a value that `Object.values` gives.
- `ObjectEntry` has the number keys too, as their strings, and gives the pairs of each member of a union, not only those of the keys they share.
- `EntryOf` is gone: use `ObjectEntry`. `EntryOf` let any key go with any value, and gave a number and a symbol key as they are.
- `AllKeys` and `CommonKeys` give the keys as `Object.keys` does: a number key as its string, no symbol key. They take a readonly array, and are `string[]` where no key is known, as for `[]`. `CommonKeys` has an optional key that every object has, which it left out.

The package is cut from 90 types to 16. What is left turns a type into another one, or is hard to write again.

Renamed and fixed:

- `TStringOfLength` is `StringOfLength`, and `TChar` is `Char`. A string that is no literal, such as `string`, `Uppercase<string>` or a template, stays as it is: it was `never`. Of a union, they give the members of the length. A string of 1000 characters and more works.
- `StrictlyDeepArray` is `NestedArray`, and `StrictlyDeepObject` is `NestedRecord`, which no longer takes an array or another iterable.
- `IsAsyncFunction` is `ReturnsPromise`: `boolean` where the function may return a promise, as for a result of `any`, and `false` for one that never returns. It takes only a function.

Fixed:

- `Comparator<T>` compares two `T`, no longer two `T[]`: it fits `Array.prototype.sort`.
- `RemoveArrayElements` takes a union of indices, in any order, in place of a tuple in ascending order: `RemoveArrayElements<T, 0 | 2>`. It takes a readonly array too, and keeps the elements after a rest element. So does `ParametersWithout` take several.
- `RemoveArgument` keeps a `this` parameter.
- `OmitValues` makes a key optional also where its type and an omitted one overlap with neither the wider, leaves out symbol keys, keeps a record a record, and gives the copy of each member of a union.

Gone, and what to use instead (from `type-fest`, unless it says otherwise):

- `AnyFunction`, `TFunction`: `AnyFunction`, or `(...args: Args) => Result`. `AnyAsyncFunction`: `AnyAsyncFunction`. `AnyConstructor`: `Constructor` or `AbstractConstructor`. `AnyGetter`, `AnySetter`: `() => unknown`, `(value: any) => void`.
- `Validator`, `ValidatorResult`: those of `@bemoje/is`. The eight other validator types have no replacement.
- `ValueOf`: `ObjectValue` of this package. `PackageJson`: `PackageJson`. `PickPrimitive<T>`: `ConditionalPick<T, JsonPrimitive | undefined>`. `MapKeys`: `keyof Map<any, any>`. `GenericMap`: `Pick<Map<K, V>, ...>`.
- `OptionalKeys`, `GetOptional`: `OptionalKeysOf`. `RequiredKeys`, `GetRequired`: `RequiredKeysOf`. `PickOptional`, `PickRequired`: `Pick` of those keys, which goes by the `?` of a key and not by whether its value may be `undefined`.
- `Optional`, `WithOptional`: `SetOptional`. `WithRequired`: `SetRequired`. `Assign`: `Spread`. `IntersectMany<[A, B]>`: `A & B`.
- `IsDeepEqual`, `DeepEquals`, `IsStrictEqual`: `IsEqual`. `StrictEquals`: `ExtractExactly`.
- `EmptyObject`, `Primitive`: the same names. The one here took any value but `null` and `undefined` for an empty object. `JsonDefinedPrimitive`: `Exclude<JsonPrimitive, null>`. `StringKeyObject<V>`: `Record<string, V>`.
- `Tail`: `ArrayTail`. `RemoveArrayElement<T, I>`: `ArraySplice<T, I, 1>`, or `RemoveArrayElements` of this package. `SetArrayElement<T, I, V>`: `ArraySplice<T, I, 1, [V]>`. `Increment`, `Decrement`: `Sum<T, 1>`, `Subtract<T, 1>`.
- `TDigits`: `DigitCharacter`. `TDigit<T>`: `T & DigitCharacter`. `TLengthOfString`: `StringLength`. `TNonEmptyString`, `TStringNotOfLength<S, 0>`: `NonEmptyString`.
- `EmptyTuple`: `readonly []`. `ToMethod`: `Thisify` of `@bemoje/fn`. `AnyPrototype` and `ParametersFirstOptional` have no replacement: neither could do what its name said.
- `KeyOf<T, X>`, `NumberKeyOf`, `SymbolKeyOf`: `keyof T & X`. `FunctionPrototype`, `NamedFunction`: `Function`. `PredicateFn`, `PredicateFnUnstrict`: `(...args: Args) => boolean | void`. `TStringParser<T>`: `(value: string) => T`. `StringValObject<T>`: `Record<keyof T, string>`. `UnknownValueObject<T>`: `Record<keyof T, unknown>`. `DeepArray`, `DeepObject`: `NestedArray`, `NestedRecord`. The eight `Locale*` types: `TupleOf<12, string>` and `TupleOf<7, string>`.
