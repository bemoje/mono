import type { ConfigMistake } from '../../types/ConfigMistake'
import { textOfMistake } from './textOfMistake'

/**
 * The error of a config that has mistakes. The message has a line for each mistake, and may end with a line of its own.
 */
export class InvalidConfigError extends Error {
  constructor(
    readonly mistakes: readonly ConfigMistake[],
    /** What the config file has, with the defaults of its schema filled in. */
    readonly content?: unknown,
    lastLine?: string
  ) {
    const lines = mistakes.map((mistake) => {
      return `  ${textOfMistake(mistake)}`
    })
    super(['Invalid config.', ...lines, ...(lastLine ? [lastLine] : [])].join('\n'))
    // this is the name of the error of a schema too, which marks both as errors
    // of the config
    this.name = 'SchemaValidationError'
  }
}
