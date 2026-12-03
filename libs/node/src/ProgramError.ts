import type { ProgramResult } from './types/ProgramResult'

/**
 * The error of a program that failed, thrown when it was asked for (`throwOnFailure` of `runProgram` and
 * `runProgramSync`, and always by `runGit`): it ended with an exit code that is not 0, or it was canceled or timed out.
 * The message says the command and how it ended, followed by what the program wrote; `result` holds all of it.
 */
export class ProgramError extends Error {
  override name = 'ProgramError'

  constructor(
    /** The program that was started. */
    readonly program: string,
    /** The arguments it was given. */
    readonly args: readonly string[],
    /** How it ended and what it wrote. */
    readonly result: ProgramResult
  ) {
    const command = [program, ...args].map(quoteIfNeeded).join(' ')
    const how = result.canceled
      ? 'was canceled'
      : result.timedOut
        ? 'timed out'
        : result.endedBySignal
          ? `was ended by ${result.endedBySignal}`
          : `failed with exit code ${result.exitCode}`
    const output = result.output.trim()
    super(`${command} ${how}${output ? `:\n${output}` : ''}`)
  }
}

/** An argument as it would be typed: in double quotes when it is empty or holds a space or a quote. */
function quoteIfNeeded(arg: string): string {
  return arg === '' || /[\s"']/.test(arg) ? JSON.stringify(arg) : arg
}
