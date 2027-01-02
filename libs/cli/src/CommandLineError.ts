import type { ParseArgvResult } from './types/ParseArgvResult'

/**
 * The error of a command line that is not valid, such as one with an unknown option or without a required argument.
 * Executing the `ParseArgvResult` of such a command line rejects with it.
 *
 * The message of the error has one line for each error of the command line.
 */
export class CommandLineError extends Error {
  constructor(
    /** One message for each error of the command line. */
    readonly errors: readonly string[]
  ) {
    super(errors.join('\n'))
    this.name = 'CommandLineError'
  }
}
