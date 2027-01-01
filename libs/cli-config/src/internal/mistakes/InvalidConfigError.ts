import type { ConfigMistake } from '../../types/ConfigMistake'
import { textOfMistake } from './textOfMistake'

/** A config with mistakes: its message has a line for each. */
export class InvalidConfigError extends Error {
  constructor(
    readonly mistakes: readonly ConfigMistake[],
    /** what the config says, with its defaults filled in */
    readonly content?: unknown,
    lastLine?: string
  ) {
    const lines = mistakes.map((mistake) => {
      return `  ${textOfMistake(mistake)}`
    })
    super(['Invalid config.', ...lines, ...(lastLine ? [lastLine] : [])].join('\n'))
    // as that of a schema: an error of what the config holds
    this.name = 'SchemaValidationError'
  }
}
