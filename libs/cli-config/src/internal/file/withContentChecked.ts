import type { ConfigMistake } from '../../types/ConfigMistake'
import type { ConfigValidator } from '@bemoje/config/ConfigValidator'
import { InvalidConfigError } from '../mistakes/InvalidConfigError'
import { SchemaValidationError } from '@bemoje/tschema/SchemaValidationError'
import { identity } from 'es-toolkit/function/identity'
import { schemaMistakesOf } from '../mistakes/schemaMistakesOf'
import { toError } from '@bemoje/fn/toError'

type Filled<T> = { config: T; mistakes: ConfigMistake[] }

type Checks<T> = {
  /** says more of a mistake of the schema */
  explained?: (mistake: ConfigMistake) => ConfigMistake
  furtherMistakesOf: (config: T, mistakes: readonly ConfigMistake[]) => ConfigMistake[]
  isRefused: (mistake: ConfigMistake) => boolean
  /** fills in what the defaults of a schema cannot say */
  withMore?: (config: T) => T
}

/**
 * A validator that finds the mistakes of a content: those of the schema, then those that `furtherMistakesOf` finds. It
 * throws for those that `isRefused`, and else gives the content as it is written, filled in.
 */
export function withContentChecked<T>(
  validator: ConfigValidator<T>,
  { explained = identity, furtherMistakesOf, isRefused, withMore = identity }: Checks<T>
): ConfigValidator<T> {
  return {
    applyDefaults(content) {
      const { config: filled, mistakes: ofSchema } = filledIn(validator, content)
      const mistakes = ofSchema.map(explained)
      const config = withMore(filled)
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
