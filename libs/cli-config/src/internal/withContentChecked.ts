import type { ConfigValidator } from '@bemoje/config/ConfigValidator'

/** A validator that also refuses a content with problems, a line each. It gives the content as it is written. */
export function withContentChecked<T>(
  validator: ConfigValidator<T>,
  problemsOf: (config: T) => string[]
): ConfigValidator<T> {
  return {
    applyDefaults(content) {
      const config = validator.applyDefaults(content)
      const lines = problemsOf(config).map((problem) => {
        return `  ${problem}`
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
