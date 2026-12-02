import { CheckFailedError } from './CheckFailedError'

/**
 * Runs a check for the command line: a check that failed (`CheckFailedError`) has printed its findings, and sets the
 * exit code to the one of the error (1, unless it has one of its own) with nothing more to print but what `onFailure`
 * prints. Any other error is not a failed check but a
 * crash, and is thrown on.
 */
export async function checkFailureToExitCode(
  check: () => Promise<unknown>,
  onFailure?: (error: CheckFailedError) => void
): Promise<void> {
  try {
    await check()
  } catch (error) {
    if (!(error instanceof CheckFailedError)) {
      throw error
    }
    onFailure?.(error)
    process.exitCode = error.exitCode
  }
}
