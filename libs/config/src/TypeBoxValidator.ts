import type { ConfigValidator } from './types/ConfigValidator'
import type { Static } from '@sinclair/typebox'
import type { TSchema } from '@sinclair/typebox'
import { Value } from '@sinclair/typebox/value'
import { assertValidSchema } from '@bemoje/tschema/assertValidSchema'
import { isPlainObject } from 'es-toolkit/predicate/isPlainObject'

/** A config checked against a TypeBox schema, and filled in with the defaults of the schema. */
export class TypeBoxValidator<Schema extends TSchema> implements ConfigValidator<Static<Schema>> {
  constructor(readonly schema: Schema) {}

  isValid(config: unknown): config is Static<Schema> {
    return Value.Check(this.schema, config)
  }

  assertValid(config: unknown): asserts config is Static<Schema> {
    assertValidSchema(this.schema, config, 'Invalid config.')
  }

  /** Fills in the defaults of what is not there. The content it is handed is not changed. */
  applyDefaults(content?: unknown): Static<Schema> {
    // of no content, the properties of an empty object get their defaults
    const defaulted = Value.Default(this.schema, content === undefined ? {} : Value.Clone(content))
    const filled = keepWritten(content, defaulted)
    this.assertValid(filled)
    return filled
  }
}

// TypeBox also changes what is there, as an array into an object: of what it
// gives, only what was not written is taken
function keepWritten(written: unknown, defaulted: unknown): unknown {
  if (written === undefined) {
    return defaulted
  }
  if (Array.isArray(written) && Array.isArray(defaulted)) {
    return defaulted.map((item, i) => {
      return keepWritten(written[i], item)
    })
  }
  if (!isPlainObject(written) || !isPlainObject(defaulted)) {
    return written
  }
  const kept = Object.entries(written).map(([key, value]) => {
    return [key, keepWritten(value, Object.hasOwn(defaulted, key) ? defaulted[key] : undefined)]
  })
  // built from entries, which also keeps a key named __proto__
  return Object.fromEntries([...Object.entries(defaulted), ...kept])
}
