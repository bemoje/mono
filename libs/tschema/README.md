# @bemoje/tschema

TypeScript schema validation utilities based on TypeBox.

[![TypeScript](https://img.shields.io/badge/TypeScript-6-blue)](https://www.typescriptlang.org/) [![Module](https://img.shields.io/badge/Module-ESM-yellow)](https://nodejs.org/api/esm.html)

## Exports

<!-- EXPORTS_START generated, overwritten -->

- [**SchemaValidationError**](./src/SchemaValidationError.ts): Error thrown when a value does not match a given schema. It holds each violation, with its details. Its message is the one given and a line for each place that is violated: where it is, what was expected and what is there, as `port: Expected number, got "80"`.
- [**assertValidSchema**](./src/assertValidSchema.ts): Asserts that data conforms to a TypeBox schema, and throws with each violation if it does not.

<!-- EXPORTS_END -->

## Usage

### Assertion & Validation

Assert that unknown data conforms to a [TypeBox](https://github.com/sinclairzx81/typebox) schema. Throws a structured validation error containing individual violation details.

```ts
import { Type } from '@sinclair/typebox'
import { assertValidSchema, SchemaValidationError } from '@bemoje/tschema'

const userSchema = Type.Object({ name: Type.String(), age: Type.Number() })

const data = { name: 'Alice', age: 'thirty' }

try {
  assertValidSchema(userSchema, data, 'Invalid user data')
} catch (error) {
  if (error instanceof SchemaValidationError) {
    console.error(error.message) // 'Invalid user data\n  age: Expected number, got "thirty"'
    console.error(error.value) // The originally validated object
    console.error(error.errors) // Array of specific TypeBox ValueErrors
  }
}
```
