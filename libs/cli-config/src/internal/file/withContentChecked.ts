import type { ConfigMistake } from '../../types/ConfigMistake'
import type { ConfigValidator } from '@bemoje/config/ConfigValidator'
import { InvalidConfigError } from '../mistakes/InvalidConfigError'
import { SchemaValidationError } from '@bemoje/tschema/SchemaValidationError'
import { identity } from 'es-toolkit/function/identity'
import { schemaMistakesOf } from '../mistakes/schemaMistakesOf'
import { toError } from '@bemoje/fn/toError'

type Filled<T> = { config: T; mistakes: ConfigMistake[] }

type Checks<T> = {
  /** Adds an explanation to a mistake that the schema found. */
  explained?: (mistake: ConfigMistake) => ConfigMistake
  /** Finds the mistakes that the schema does not. It gets the `mistakes` of the schema. */
  furtherMistakesOf: (config: T, mistakes: readonly ConfigMistake[]) => ConfigMistake[]
  /** Whether the validator throws for the `mistake`. */
  isFatal: (mistake: ConfigMistake) => boolean
  /** Adds to the config what the defaults of a schema cannot say. */
  withMore?: (config: T) => T
}

/**
 * Creates a validator that lists every mistake of a config, and not only the mistakes that the schema finds. Of these
 * mistakes, `isFatal` says which make it throw. When there is none of them, it returns the config with its defaults
 * filled in.
 */
export function withContentChecked<T>(
  validator: ConfigValidator<T>,
  { explained = identity, furtherMistakesOf, isFatal, withMore = identity }: Checks<T>
): ConfigValidator<T> {
  return {
    applyDefaults(content) {
      const { config: filled, mistakes: ofSchema } = filledIn(validator, content)
      const mistakes = ofSchema.map(explained)
      const config = withMore(filled)
      const fatal = [...mistakes, ...furtherMistakesOf(config, mistakes)].filter(isFatal)
      if (fatal.length) {
        throw new InvalidConfigError(fatal, config)
      }
      return config
    },
  }
}

// the defaults are filled in also when the schema finds a mistake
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
