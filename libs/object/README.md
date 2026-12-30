# @bemoje/object

Object utilities: defining properties, walking an object in depth, reading own properties, typed copies, and the prototype and class chain.

[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue)](https://www.typescriptlang.org/) [![Module](https://img.shields.io/badge/Module-ESM-yellow)](https://nodejs.org/api/esm.html)

## Exports

<!-- EXPORTS_START generated, overwritten -->

- [**camelCaseKeys**](./src/camelCaseKeys.ts): A copy of an object with its own enumerable string keys in camel case, as es-toolkit writes it. Of keys that become the same, the value of the last wins. The type differs for non-ASCII symbols, emoji and letters without case: `'Area m²'` becomes `'areaM'`, typed `'areaM²'`.
- [**className**](./src/className.ts): The name of the class of an object, taken from its prototype chain. A class is a `'Function'`. Throws a TypeError for an object that has no class, such as one without a prototype.
- [**constructorOf**](./src/constructorOf.ts): The class of a value, taken from its prototype chain: of a class that is `Function`. It is typed to make what the value is typed as, so an object literal, whose class is `Object`, says more than it makes. Throws a TypeError for a value that has no class, such as an object without a prototype.
- [**defineAccessors**](./src/defineAccessors.ts): Defines a getter, a setter or both as a class does: configurable, not enumerable.
- [**defineGetter**](./src/defineGetter.ts): Defines a getter as a class does: configurable, not enumerable. A setter that is there stays.
- [**defineLazyProperty**](./src/defineLazyProperty.ts): Defines a property whose value is made when it is first read, and is then a plain, writable value with the same attributes: configurable and not enumerable by default. Assigned before, it is never made. Defined on a prototype, each instance gets its own value, but a read on the prototype itself makes one for all. Where the value cannot be stored, as on a frozen object or a property that is not configurable, each read makes it and an assignment throws.
- [**defineMethod**](./src/defineMethod.ts): Defines a method as a class does: writable and configurable, not enumerable.
- [**defineSetter**](./src/defineSetter.ts): Defines a setter as a class does: configurable, not enumerable. A getter that is there stays, a value is lost.
- [**getClassChain**](./src/getClassChain.ts): The superclasses of a class, or of the class of a prototype or an instance, the nearest first. They end in the `Object` of the target's realm. The class itself is left out, so the chain of `Object` and of a plain object is empty, as is that of an object that has no class. With the option to include itself, the class comes first. A class stands for itself here: it is not taken as an instance of `Function`.
- [**getOrCreate**](./src/getOrCreate.ts): The value of a key of a Map, a WeakMap or an object, or of an index of an array. When it is not there, `create` makes the value and it is stored first. A key whose value is `undefined` is there, a hole of an array is not. Of an object only own properties are read and written, so `'constructor'` and `'__proto__'` are keys as any other. An array grows to an index past its end, with holes before it. Throws a RangeError for an index that no array can have, as `-1`.
- [**getOwnProperty**](./src/getOwnProperty.ts): The value of an own property, or `undefined` where the object has no such property of its own: `'constructor'` and `'toString'` are not found on every object.
- [**getPrototypeChain**](./src/getPrototypeChain.ts): The prototypes of an object, the nearest first: prototype objects, not classes. With the option to include itself, the object comes before them.
- [**getSuperClass**](./src/getSuperClass.ts): The superclass of a class, or of the class of a prototype or an instance. `undefined` where there is none: for `Object`, a plain object, a class that extends `null` and an object that has no class.
- [**hasOwn**](./src/hasOwn.ts): `Object.hasOwn`, as a guard of the key. For an array and a record of any string, number or symbol key it is a plain boolean: there, a key that is missing now is still a key.
- [**inheritPrototypeMembers**](./src/inheritPrototypeMembers.ts): Copies the members of the prototype of one class to that of another, but `'constructor'`, the given keys and what the target has. Only what the source itself declares is copied, not what it inherits. A copied method that reads a `#` private member of the source throws a TypeError on an instance of the target.
- [**inheritStaticMembers**](./src/inheritStaticMembers.ts): Copies the static members of one class to another, but `'prototype'`, `'name'`, the given keys and what the target has. Only what the source itself declares is copied, not what it inherits. A copied method that reads a static `#` private member of the source through `this` throws a TypeError on the target.
- [**isEnumerable**](./src/isEnumerable.ts): Whether the object has the property as its own and it is enumerable. Works for an object without a prototype.
- [**omitUndefined**](./src/omitUndefined.ts): Returns a shallow copy of a plain object without the properties whose value is `undefined`.
- [**omitValues**](./src/omitValues.ts): Returns a shallow copy of a plain object without the properties whose value is one of the given values.
- [**propertyKeysOf**](./src/propertyKeysOf.ts): The own property keys of an object, in the order of `Reflect.ownKeys`: all, or those that the options keep. With the chain option, those of its prototypes follow, `Object.prototype` included. A key that several of them have is that of the nearest, which says whether it is enumerable. A number key is a string, also among the keys to ignore.
- [**setPropertyAttributes**](./src/setPropertyAttributes.ts): Sets the given attributes of own properties and leaves their other attributes and their value as they are. Throws a TypeError, with nothing set, for a key that is not own, for `'writable'` on an accessor and for a change that a property that is not configurable does not take.
- [**staticClassKeysOf**](./src/staticClassKeysOf.ts): The names of the statics that a class itself declares, not those it inherits. What every class or function has is left out, as `'length'`, `'name'` and `'prototype'`, but a static that the class declares as `'length'` or `'name'` is kept.
- [**walkObject**](./src/walkObject.ts): Walks an object or array in depth: each value in it, a holder before what it holds, with the path to it. Of an object, the own enumerable string keys are walked. A value that is no object is a leaf, a function too. An object that is found at several places is walked at each. Only one that is inside itself is left out there.

Types:

- [**AccessorDescriptor**](./src/types/AccessorDescriptor.ts): An accessor property descriptor: its attributes and a getter, a setter, or both.
- [**ObjectNode**](./src/types/ObjectNode.ts): What a walk of an object gives for each value that it finds in it.
- [**PropertyAttributes**](./src/types/PropertyAttributes.ts): The attributes of a property, apart from its value or its accessors. An accessor has no `'writable'`.
- [**PropertyKeysOptions**](./src/types/PropertyKeysOptions.ts): Which of the property keys of an object are given.
- [**StaticClassKeyof**](./src/types/StaticClassKeyof.ts): The name of a static of a class, but `'prototype'`: a number key as its string, no symbol key. A static that the class inherits is there too, and a private or protected one is not, as a type tells neither.

<!-- EXPORTS_END -->

## Installation

```bash
npm install @bemoje/object
```

## Usage

What works on a whole collection, as `filter`, `map`, `mapKeys`, `keysOf` and `entriesOf`, is in `@bemoje/iter`.

### Define Properties

Each function defines a member as a class does: configurable and not enumerable, a method also writable.

```ts
import { defineAccessors, defineGetter, defineLazyProperty, defineMethod, defineSetter } from '@bemoje/object'

const user = { first: 'Ann', last: 'Lee' }

defineMethod(user, 'greet', function (greeting: string) {
  return `${greeting}, ${this.first}`
})
defineGetter(user, 'initials', function () {
  return this.first[0] + this.last[0]
})
defineSetter(user, 'fullName', function (value: string) {
  ;[this.first, this.last] = value.split(' ')
})
defineAccessors(user, 'surname', {
  get() {
    return this.last
  },
  set(value: string) {
    this.last = value
  },
})

// Made on the first read, then a plain value. On a prototype, each instance gets its own
defineLazyProperty(user, 'avatar', function () {
  return drawAvatar(this.first)
})
```

### Set Attributes

```ts
import { isEnumerable, setPropertyAttributes } from '@bemoje/object'

const user = { name: 'Ann', password: 'x' }
setPropertyAttributes(user, ['password'], { enumerable: false })
Object.keys(user) // ['name']
isEnumerable(user, 'password') // false
```

It throws for a key that is not an own property.

### Walk in Depth

```ts
import { walkObject } from '@bemoje/object'

for (const node of walkObject({ a: { b: [1, 2] } })) {
  console.log(node.propertyPath, node.value, node.nodeType)
}
// 'a'       { b: [1, 2] }  'object'
// 'a.b'     [1, 2]         'array'
// 'a.b[0]'  1              'leaf'
// 'a.b[1]'  2              'leaf'
```

### Own Properties

```ts
import { getOwnProperty, hasOwn } from '@bemoje/object'

const labels = { ok: 'Fine', bad: 'Broken' }

function labelOf(word: string): string {
  return hasOwn(labels, word) ? labels[word] : word
}

getOwnProperty(labels, 'ok') // 'Fine'
getOwnProperty(labels, 'constructor') // undefined
```

### List Keys

```ts
import { propertyKeysOf, staticClassKeysOf } from '@bemoje/object'

class Animal {
  static legs = 4
  eat() {}
}
class Dog extends Animal {
  name = 'Rex'
  bark() {}
}

// Own keys, strings and symbols, by `type`, `enumerable` and `ignore`; with `chain`, those of the prototypes too
const ignore = propertyKeysOf(Object.prototype)
propertyKeysOf(new Dog(), { type: 'string', chain: true, ignore }) // ['name', 'bark', 'eat']

// The statics that the class itself declares
staticClassKeysOf(Animal) // ['legs']
```

### Typed Copies

```ts
import { camelCaseKeys, omitUndefined, omitValues } from '@bemoje/object'

omitUndefined({ a: 1, b: undefined }) // { a: 1 }
omitValues({ a: 1, b: null, c: '' }, [null, '']) // { a: 1 }
camelCaseKeys({ 'Member no.': 7 }) // { memberNo: 7 }
```

### Prototype and Class Chain

```ts
import { className, constructorOf, getClassChain, getPrototypeChain, getSuperClass } from '@bemoje/object'

class Animal {}
class Dog extends Animal {}
const dog = new Dog()

getPrototypeChain(dog) // [Dog.prototype, Animal.prototype, Object.prototype]
getClassChain(dog) // [Animal, Object]
getClassChain(Dog, { includeSelf: true }) // [Dog, Animal, Object]
getSuperClass(Dog) // Animal
getSuperClass({}) // undefined
constructorOf(dog) // Dog
className(dog) // 'Dog'
```

### Mixins

```ts
import { inheritPrototypeMembers, inheritStaticMembers } from '@bemoje/object'

// Copy what the source class itself declares, but for the keys named last
inheritPrototypeMembers(TargetClass, SourceClass, ['excludeMethod'])
inheritStaticMembers(TargetClass, SourceClass)
```

### Get or Create

```ts
import { getOrCreate } from '@bemoje/object'

const namesByTeam = new Map<string, string[]>()
getOrCreate(namesByTeam, 'red', () => []).push('Ann')
// Map { 'red' => ['Ann'] }
```

A Map, a WeakMap, an array by its index, or an object, of which only own keys count.
