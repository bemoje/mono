import type { RunContext } from '@bemoje/cli/RunContext'

/** Ends a run of a command that cannot go on: prints why, and sets the exit code to 1. */
export function failRun(logger: RunContext['logger'], message: string): void {
  logger.error(message)
  process.exitCode = 1
}
