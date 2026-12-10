/**
 * What `execute()` of a parse result rejects with when the command line is not valid: an option that is not known, an
 * argument that is missing, a value that is not allowed. `errors` has a message for each problem, which the message of
 * the error has a line each of.
 */
export class CommandLineError extends Error {
  constructor(readonly errors: string[]) {
    super(errors.join('\n'))
    this.name = 'CommandLineError'
  }
}
