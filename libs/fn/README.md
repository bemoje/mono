# @bemoje/fn

Higher-order function utilities for argument binding, context manipulation, spying, and method wrapping.

[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue)](https://www.typescriptlang.org/) [![Module](https://img.shields.io/badge/Module-ESM-yellow)](https://nodejs.org/api/esm.html)

## Exports

<!-- EXPORTS_START generated, overwritten -->

- [**bindArg**](./src/bindArg.ts): Binds the argument at the given index, and returns a function that takes only the remaining ones and hands on its `this`. The type of the index has to say which one it is: a union of two is refused.
- [**bindArgs**](./src/bindArgs.ts): Binds the arguments at the given indices, and returns a function that takes only the remaining ones and hands on its `this`.
- [**dethisify**](./src/dethisify.ts): Converts a function from a class method by by making the first argument take the place of the 'this' context. The reverse of @see thisify.
- [**functionSpy**](./src/functionSpy.ts): Wraps a function so that the given @see IFunctionSpyStrategy will be applied.
- [**setLength**](./src/setLength.ts): Set the length of a function.
- [**setName**](./src/setName.ts): Set the name of a function.
- [**setNameAndLength**](./src/setNameAndLength.ts): Preserves the name and length of a function or class constructor
- [**thisProxy**](./src/thisProxy.ts): Returns a function that redirects or 'proxies' the 'this' context of the input function to a property of a given key.
- [**thisify**](./src/thisify.ts): Converts a function to a class method by making the 'this' context the first argument.
- [**toError**](./src/toError.ts): The thrown value as an Error: an Error as it is, also of another realm where the runtime has `Error.isError`, any other value wrapped, as the `cause` of an Error with its text as the message ('Unknown error occurred.' for `null`, `undefined`, `''` and a value that cannot be made text). Never throws.
- [**transformReturnValue**](./src/transformReturnValue.ts): Wraps a function to transform its return value using a transform function.
- [**tryCatch**](./src/tryCatch.ts): Executes a function and returns its result, or an Error instance if thrown.
- [**tryCatchAsync**](./src/tryCatchAsync.ts): Executes an async function and returns its result, or an Error instance if thrown.
- [**wrapMethods**](./src/wrapMethods.ts): Wrap methods, getters and setters of an object with custom logic.

Types:

- [**DescriptorMethodType**](./src/types/DescriptorMethodType.ts): The kind of a property that wrapMethods wraps: a getter, a setter or a method.
- [**FunctionSpyOptions**](./src/types/FunctionSpyOptions.ts): Options of functionSpy.
- [**GetterWrapper**](./src/types/GetterWrapper.ts): Returns the function that replaces a getter in wrapMethods, or undefined to leave it as it is.
- [**IFunctionSpyStrategy**](./src/types/IFunctionSpyStrategy.ts): What a function wrapped by functionSpy does before it is invoked and before it returns.
- [**IgnorePredicate**](./src/types/IgnorePredicate.ts): Decides whether a call of a function wrapped by functionSpy skips the spy.
- [**MethodFilter**](./src/types/MethodFilter.ts): Decides whether wrapMethods wraps a method, getter or setter of the target.
- [**MethodWrapper**](./src/types/MethodWrapper.ts): Returns the function that replaces a method in wrapMethods, or undefined to leave it as it is.
- [**SetterWrapper**](./src/types/SetterWrapper.ts): Returns the function that replaces a setter in wrapMethods, or undefined to leave it as it is.
- [**Thisify**](./src/types/Thisify.ts): The type of a function F converted to a method of T by thisify: its first argument becomes the 'this' context.
- [**WrapMethodsStrategy**](./src/types/WrapMethodsStrategy.ts): What wrapMethods wraps, and how it wraps methods, getters and setters.

<!-- EXPORTS_END -->

## Installation

```bash
npm install @bemoje/fn
```

## Usage

### Bind Arguments

Partially apply arguments at specific positions:

```ts
import { bindArg, bindArgs } from '@bemoje/fn'

function greet(greeting: string, name: string, punctuation: string) {
  return `${greeting}, ${name}${punctuation}`
}

const greetHello = bindArg(greet, 0, 'Hello')
greetHello('World', '!') // 'Hello, World!'

const greetHelloWorld = bindArgs(greet, { 0: 'Hello', 1: 'World' })
greetHelloWorld('!') // 'Hello, World!'
```

### Convert Between `this` and First Argument

```ts
import { thisify, dethisify } from '@bemoje/fn'

// Convert a standalone function into a method
function getFullName(target: { first: string; last: string }) {
  return `${target.first} ${target.last}`
}

const method = thisify(getFullName)
// Now usable as: obj.getFullName = method

// Convert a method into a standalone function
const standalone = dethisify(method)
standalone({ first: 'John', last: 'Doe' }) // 'John Doe'
```

### Redirect `this` Context

```ts
import { thisProxy } from '@bemoje/fn'

function getName(this: { name: string }) {
  return this.name
}

// Redirect `this` to a property key
const proxied = thisProxy(getName, 'inner')
// When called on { inner: { name: 'test' } }, returns 'test'
```

### Function Spy

Wrap functions with before/after hooks:

```ts
import { functionSpy, type IFunctionSpyStrategy } from '@bemoje/fn'

const timingStrategy: IFunctionSpyStrategy<unknown, number> = {
  onInvoke(_ctx, _args) {
    return performance.now()
  },
  onReturn(startTime, retval) {
    console.log(`Took ${performance.now() - startTime}ms`)
    return retval
  },
}

const timed = functionSpy(myFunction, timingStrategy)
```

### Transform Return Values

```ts
import { transformReturnValue } from '@bemoje/fn'

function getItems() {
  return [3, 1, 2]
}

const getSorted = transformReturnValue(getItems, (arr) => arr.sort())
getSorted() // [1, 2, 3]
```

### Wrap Object Methods

```ts
import { wrapMethods } from '@bemoje/fn'

wrapMethods(myObject, {
  filter: (_target, key, _type, _des) => key !== 'skip',
  onMethod: (_target, key, original) => {
    return function (this: unknown, ...args) {
      console.log(`Calling ${String(key)}`)
      return Reflect.apply(original, this, args)
    }
  },
})
```

### Catch Errors

```ts
import { toError, tryCatch } from '@bemoje/fn'

const result = tryCatch(() => JSON.parse(text)) // the value, or what was thrown as an Error

try {
  connect()
} catch (error) {
  console.error(toError(error).message) // also for a thrown value that is no Error
}
```

### Function Metadata

```ts
import { setName, setLength, setNameAndLength } from '@bemoje/fn'

const fn = () => {}
setName('myFn', fn) // fn.name === 'myFn'
setLength(3, fn) // fn.length === 3
```
