import type { ConfigValidator } from './types/ConfigValidator'
import type { Static } from '@sinclair/typebox'
import type { TSchema } from '@sinclair/typebox'
import { Value } from '@sinclair/typebox/value'
import { assertValidSchema } from '@bemoje/tschema/assertValidSchema'

/** A config checked against a TypeBox schema, and filled in with the defaults of the schema. */
export class TypeBoxValidator<Schema extends TSchema> implements ConfigValidator<Static<Schema>> {
  constructor(readonly schema: Schema) {}

  isValid(config: unknown): config is Static<Schema> {
    return Value.Check(this.schema, config)
  }

  assertValid(config: unknown): asserts config is Static<Schema> {
    assertValidSchema(this.schema, config, 'Invalid config.')
  }

  /** Fills the defaults into the content it is handed. */
  applyDefaults(content: unknown = {}): Static<Schema> {
    const filled = Value.Default(this.schema, content)
    this.assertValid(filled)
    return filled
  }
}
