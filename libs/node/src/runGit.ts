import type { RunProgramOptions } from './types/RunProgramOptions'
import { runProgram } from './runProgram'

/**
 * Runs git with the given arguments, as `runProgram` does, and resolves with what it wrote to stdout, trimmed. With
 * `stdio: 'inherit'` it writes to the terminal, and resolves with ''.
 *
 * @throws {ProgramError} When git fails: its message holds what git wrote, its stderr in `result.stderr` (rejects).
 * @throws {Error} If git cannot be started.
 */
export async function runGit(
  args: readonly string[],
  options: Omit<RunProgramOptions, 'throwOnFailure'> = {}
): Promise<string> {
  const { stdout } = await runProgram('git', args, { ...options, throwOnFailure: true })
  return stdout.trim()
}
