import type { TSchema } from '@sinclair/typebox'
import { Value } from '@sinclair/typebox/value'
import type { ValueError } from '@sinclair/typebox/compiler'
import { ValueErrorIterator } from '@sinclair/typebox/compiler'

/**
 * Error thrown when a value does not match a given schema.
 * Contains an array of ValueError instances with details about each violation. Its message is the one given and a
 * line for each place that is violated: where it is, what was expected and what is there, as
 * `port: Expected number, got "80"`.
 */
export class SchemaValidationError extends Error {
  readonly value: unknown
  readonly errors: ValueError[]
  constructor(errors: TSchema | ValueError[] | ValueErrorIterator, value: unknown, message: string) {
    const list = Array.isArray(errors)
      ? errors
      : errors instanceof ValueErrorIterator
        ? Array.from(errors)
        : Array.from(Value.Errors(errors, value))
    // The first violation of each place: a property that is not there is also not of its type
    const first = list.filter((error, i) => {
      return (
        list.findIndex((other) => {
          return other.path === error.path
        }) === i
      )
    })
    super([message, ...first.map(describeError)].join('\n'))
    this.name = 'SchemaValidationError'
    this.value = value
    this.errors = list
  }
}

/** A violation as a line of the message: its path without the first slash, what was expected and what is there. */
function describeError({ path, message, value, schema }: ValueError): string {
  // The values of a union of literals say more than that one of a union was expected
  const anyOf = schema.anyOf as TSchema[] | undefined
  const literals = anyOf?.every((option) => {
    return 'const' in option
  })
    ? anyOf.map((option) => {
        return show(option.const)
      })
    : undefined
  const expected = literals ? `Expected one of ${literals.join(', ')}` : message
  return `  ${path.slice(1) || 'the value'}: ${expected}${value === undefined ? '' : `, got ${show(value)}`}`
}

/** A value as JSON, the start of it when it is long: as text when JSON has no form of it, as a bigint. */
function show(value: unknown): string {
  let text: string
  try {
    // Nothing for what JSON has no form of, as a function
    text = JSON.stringify(value) ?? String(value)
  } catch {
    text = String(value)
  }
  return text.length > 60 ? `${text.slice(0, 60)}...` : text
}
