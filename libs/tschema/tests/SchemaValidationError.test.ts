import { SchemaValidationError } from '../src/SchemaValidationError'
import { Type } from '@sinclair/typebox'
import { Value } from '@sinclair/typebox/value'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'

describe(SchemaValidationError.name, () => {
  it('should create an instance from an array of errors', () => {
    const schema = Type.Object({ name: Type.String() })
    const value = { name: 123 }
    const errors = [...Value.Errors(schema, value)]

    const error = new SchemaValidationError(errors, value, 'Custom error message')

    expect(error).toBeInstanceOf(SchemaValidationError)
    expect(error.errors).toEqual(errors)
    expect(error.value).toEqual(value)
    expect(error.message).toBe('Custom error message\n  name: Expected string, got 123')
  })

  it('should create an instance from a ValueErrorIterator', () => {
    const schema = Type.Object({ name: Type.String() })
    const value = { name: 123 }
    const errorIterator = Value.Errors(schema, value)

    const error = new SchemaValidationError(errorIterator, value, 'Validation failed')

    expect(error).toBeInstanceOf(SchemaValidationError)
    expect(error.errors.length).toBeGreaterThan(0)
    expect(error.value).toEqual(value)
  })

  it('should create an instance from a TSchema', () => {
    const schema = Type.Object({ name: Type.String() })
    const value = { name: 123 }

    const error = new SchemaValidationError(schema, value, 'Schema validation failed')

    expect(error).toBeInstanceOf(SchemaValidationError)
    expect(error.errors.length).toBeGreaterThan(0)
    expect(error.value).toEqual(value)
  })

  it('should have only the message given when nothing is violated', () => {
    expect(new SchemaValidationError([], {}, 'Invalid.').message).toBe('Invalid.')
  })

  it('should say in its message where each violation is, what was expected and what is there', () => {
    const schema = Type.Object({
      port: Type.Integer(),
      mode: Type.Union([Type.Literal('fast'), Type.Literal('safe')]),
      dirs: Type.Array(Type.String()),
      size: Type.Union([Type.String(), Type.Number()]),
      name: Type.String(),
    })
    const value = { port: '80', mode: 'slow', dirs: ['a', 1], size: null }
    expect(new SchemaValidationError(schema, value, 'Invalid config.').message).toBe(
      [
        'Invalid config.',
        '  name: Expected required property',
        '  port: Expected integer, got "80"',
        '  mode: Expected one of "fast", "safe", got "slow"',
        '  dirs/1: Expected string, got 1',
        '  size: Expected union value, got null',
      ].join('\n')
    )
  })

  it('should say what a value that is not an object is, the start of a long one, and one that JSON has no form of', () => {
    const message = (value: unknown) => {
      return new SchemaValidationError(Type.String(), value, 'Invalid.').message
    }
    expect(message(1)).toBe('Invalid.\n  the value: Expected string, got 1')
    expect(message({ text: 'x'.repeat(100) })).toBe(
      `Invalid.\n  the value: Expected string, got {"text":"${'x'.repeat(51)}...`
    )
    expect(message(1n)).toBe('Invalid.\n  the value: Expected string, got 1')
    expect(message(Symbol.for('s'))).toBe('Invalid.\n  the value: Expected string, got Symbol(s)')
  })
})
