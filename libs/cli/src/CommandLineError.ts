/**
 * What running a parsed command line rejects with when it is not valid: an option that is not known, an argument that
 * is missing, a value that is not allowed. The message of the error has a line for each problem.
 */
export class CommandLineError extends Error {
  constructor(
    /** a message for each problem */
    readonly errors: readonly string[]
  ) {
    super(errors.join('\n'))
    this.name = 'CommandLineError'
  }
}
