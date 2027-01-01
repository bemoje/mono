import type { ConfigValidator } from '@bemoje/config/ConfigValidator'
import type { DefaultValues } from './DefaultValues'
import type { Option } from '@bemoje/cli/Option'
import { readDefaultValues } from './readDefaultValues'

/**
 * A validator that also refuses a default that the command line would refuse. It gives the content as it is
 * written.
 */
export function withDefaultsChecked<T>(
  validator: ConfigValidator<T>,
  commands: ReadonlyMap<string, readonly Option[]>
): ConfigValidator<T> {
  return {
    applyDefaults(content) {
      const config = validator.applyDefaults(content)
      const { defaults } = config as { defaults: DefaultValues }
      const lines = readDefaultValues(commands, defaults).flatMap(({ place, problems }) => {
        return problems.map((problem) => {
          return `  ${place}: ${problem}`
        })
      })
      if (lines.length) {
        const error = new Error(['Invalid config.', ...lines].join('\n'))
        // as that of the schema: an error of what the config holds
        error.name = 'SchemaValidationError'
        throw error
      }
      return config
    },
  }
}
