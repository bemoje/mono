/**
 * What a check throws when it ran to the end and found what it checks for, as opposed to an error that stopped it. A
 * check has printed its findings by then, so the message says what failed in a line or two.
 */
export class CheckFailedError extends Error {
  override name = 'CheckFailedError'

  /**
   * @param message - What failed.
   * @param exitCode - The exit code that the command line ends with. A tool that the check ran has one of its own.
   */
  constructor(
    message: string,
    readonly exitCode: number = 1
  ) {
    super(message)
  }
}
