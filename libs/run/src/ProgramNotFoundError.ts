/** What a function of run throws before the start when the program is not there: no such name on the PATH, or no such file. */
export class ProgramNotFoundError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ProgramNotFoundError'
  }
}
