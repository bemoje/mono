import type { ConfigMistake } from '../types/ConfigMistake'

/** A config with mistakes: its message has a line for each. */
export class InvalidConfigError extends Error {
  constructor(
    readonly mistakes: readonly ConfigMistake[],
    /** what the config says, with its defaults filled in */
    readonly content?: unknown
  ) {
    const lines = mistakes.map(({ place, problem }) => {
      return `  ${place.join('/') || 'the value'}: ${problem}`
    })
    super(['Invalid config.', ...lines].join('\n'))
    // as that of a schema: an error of what the config holds
    this.name = 'SchemaValidationError'
  }
}
