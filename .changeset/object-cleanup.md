---
'@bemoje/object': major
---

The package is cut to what adds something over JS, `@bemoje/iter` and es-toolkit.

New:

- `getOrCreate(collection, key, create)`: the value of a key of a Map, a WeakMap or an object, made and stored first when the key is not there. Its type takes `getOrCreate(new Map<string, string[]>(), 'a', () => [])`. It replaces `objGetOrDefault`, and looks only at own keys, so `'constructor'` is no longer found on an empty object. It also replaces `mapGetOrDefault` of the map package, which is gone: `create` gets only the key, and the collection has to be a real Map or WeakMap. For an array it replaces `arrGetOrDefault` of the array package, which is gone, and throws a RangeError for an index that is no whole number from 0.
- `setPropertyAttributes(object, keys, attributes)` replaces `setEnumerable`, `setNonEnumerable`, `setNonConfigurable`, `setNonWritable` and `setWritable`: `setNonEnumerable(o, 'a', 'b')` is `setPropertyAttributes(o, ['a', 'b'], { enumerable: false })`. It throws for a key that is not own, which used to make a new property, and for `writable` on an accessor, which used to destroy it.

Renamed:

- `getKeys(o, options)` is `propertyKeysOf`. `ignoreSymbols` is `type: 'string'`, `ignoreStrings` is `type: 'symbol'`, `ignoreNonEnumerable` is `enumerable: true` and `ignoreEnumerable` is `enumerable: false`. `ignore` takes any iterable, and a number in it. With `chain`, the keys of the prototypes come too. The result is typed `string[]` or `symbol[]` by `type`; it was always both. `getKeysPreset(options)` is `(o) => propertyKeysOf(o, options)`.
- `iterateObject` is `walkObject`, and its type `IterateObjectYield` is `ObjectNode`. It walks an object that is found at several places at each, and leaves out only one that is inside itself. `propertyPath` is typed as a string, and a key that is empty or holds `.`, `[` or `]` is written `["a.b"]`. `nodeType` says what the value is: `'object'`, `'array'` or `'leaf'`. A value is typed `unknown`: the second type parameter is gone.
- `hasOwnProperty` is `hasOwn`, and narrows the key to a key of the object. For an array and a record of any string, number or symbol key it gives a plain boolean.
- `AccessorsDescriptorAttributes` and `ValueDescriptorAttributes` are `PropertyAttributes`.

Changed:

- `staticClassKeysOf` keeps a static that the class declares as `name` or `length`, of a frozen class too, leaves out `arguments` and `caller` of a function that is not strict, and takes an abstract class. `StaticClassKeyof` has a number key as its string, and no symbol key.
- `getOwnProperty` is typed with the value of the property. It was always typed `undefined`.
- `defineMethod` takes only a function.
- `defineLazyProperty` keeps the attributes of the property when it stores the value, which used to become enumerable and read-only. It can be assigned, before the first read too, and a read no longer throws on a frozen object or with `configurable: false`: there each read makes the value. It also replaces `objDefineLazyProperty`, whose property was enumerable: pass `{ enumerable: true }`. On a prototype each instance now gets its own value.
- `constructorOf`, `getClassChain` and `getSuperClass` return classes that can be constructed, typed as `Constructor` of type-fest. `constructorOf` returned `any`.
- `camelCaseKeys`, `omitValues` and `omitUndefined` take only a plain object, one whose prototype is `Object.prototype` or `null`: a Promise and an iterable do not compile, and an instance of a class throws. Give `{ ...instance }`.
- `inheritPrototypeMembers` and `inheritStaticMembers` take an abstract class.
- `omitValues` and `omitUndefined` keep an own `__proto__` key as a key: it used to set the prototype of the result.
- The result type of `omitValues` and `omitUndefined` leaves out symbol keys, as the result does, keeps a record a record, and has a key optional also where its type and an omitted one overlap with neither the wider.

Gone, and what to use instead:

- `toError`: the same function of `@bemoje/fn`.
- `objGet`, `objHas`, `hasProperty`, `hasPrototypeChainProperty`, `objSet`, `objDelete`, `objGetOrDefaultValue`, `objUpdate`: `o[k]`, `k in o`, `k in Object.getPrototypeOf(o)`, `o[k] = v`, `delete o[k]`, `o[k] ??= v`, `o[k] = f(o[k])`.
- `deleteNullishPropsMutable`, `filterObjectMutable`, `objOmitKeysMutable`: `filter` and `filterKeys` of `@bemoje/iter`, or `omit` of es-toolkit. They return a copy.
- `objSortKeys`: `sortKeys` of `@bemoje/iter`, whose order does not depend on the locale, or `sort` to order by the values.
- `sortKeysLike`: `pick` of es-toolkit, which makes up no missing keys.
- `mapObjectEntries(o, (key, value) => [newKey, newValue])`: `flatMap(o, (value, key) => [[newKey, newValue]])` of `@bemoje/iter`.
- `getConfigurableMethodOrGetterKeys`: `propertyKeysOf(o, { type: 'string' }).filter(...)`. `objSize`: `Object.keys(o).length`.
- `defineProperty`, `defineValue`: `Object.defineProperty`, whose attributes are `false` when left out.
- `objUpdatePropertyDescriptors`, `objPropertyValueToGetter`: `setPropertyAttributes`, for read-only with `{ writable: false }`.
- `isAccessorDescriptor`, `isValueDescriptor`, `isMethodValueDescriptor`: `'get' in descriptor`, `'value' in descriptor`, `typeof descriptor.value === 'function'`.
- `createObjectMerger`, `objAssign`: `Object.assign(target, filter(source, (value) => value != null))`, with `filter` of `@bemoje/iter`. `createArrayMerger`, `arrAssign`: a loop.
- `objDeepFreeze`: `deepFreeze` of es-toolkit, which takes a cycle and a class.
- `keysOf`, `valuesOf`, `entriesOf`: the same functions of `@bemoje/iter`. They type a number key, which had the type `never`, give each key with the type of its value, and throw for a Set, an array, an iterator and an instance of a class.
- `objToMap`: `new Map(entriesOf(o))`, with `entriesOf` of `@bemoje/iter`. `iterableFirstElement`: `const [first] = iterable`.
- `propertyIsEnumerable`: `isEnumerable`. `getSuperClasses`: `getClassChain`.
- The types of these functions, and the four parts of `AccessorDescriptor`.
