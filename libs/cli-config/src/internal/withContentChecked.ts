import type { ConfigMistake } from '../types/ConfigMistake'
import type { ConfigValidator } from '@bemoje/config/ConfigValidator'
import { InvalidConfigError } from './InvalidConfigError'
import { SchemaValidationError } from '@bemoje/tschema/SchemaValidationError'
import { schemaMistakesOf } from './schemaMistakesOf'
import { toError } from '@bemoje/fn/toError'

type Filled<T> = { config: T; mistakes: ConfigMistake[] }

/**
 * A validator that finds the mistakes of a content: those of the schema, then those that `furtherMistakesOf` finds. It
 * throws for those that `isRefused`, and else gives the content as it is written, filled in.
 */
export function withContentChecked<T>(
  validator: ConfigValidator<T>,
  furtherMistakesOf: (config: T, mistakes: readonly ConfigMistake[]) => ConfigMistake[],
  isRefused: (mistake: ConfigMistake) => boolean
): ConfigValidator<T> {
  return {
    applyDefaults(content) {
      const { config, mistakes } = filledIn(validator, content)
      const refused = [...mistakes, ...furtherMistakesOf(config, mistakes)].filter(isRefused)
      if (refused.length) {
        throw new InvalidConfigError(refused, config)
      }
      return config
    },
  }
}

// also what the schema does not allow is filled in
function filledIn<T>(validator: ConfigValidator<T>, content: unknown): Filled<T> {
  try {
    return { config: validator.applyDefaults(content), mistakes: [] }
  } catch (error) {
    if (error instanceof SchemaValidationError) {
      return { config: error.value as T, mistakes: schemaMistakesOf(error) }
    }
    throw toError(error)
  }
}
