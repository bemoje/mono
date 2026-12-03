import { ProgramError } from '../ProgramError'
import type { ProgramResult } from '../types/ProgramResult'

/**
 * The result of a program, or, when the caller asked for it, a `ProgramError` when the program failed: an exit code
 * that is not 0, or it was canceled or timed out.
 */
export default function settle(
  program: string,
  args: readonly string[],
  result: ProgramResult,
  throwOnFailure: boolean
): ProgramResult {
  if (throwOnFailure && (result.exitCode !== 0 || result.canceled || result.timedOut)) {
    throw new ProgramError(program, args, result)
  }
  return result
}
