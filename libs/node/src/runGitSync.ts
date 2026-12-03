import type { RunProgramSyncOptions } from './types/RunProgramSyncOptions'
import { runProgramSync } from './runProgramSync'

/**
 * Runs git with the given arguments and waits for it, as `runProgramSync` does, and returns what it wrote to stdout,
 * trimmed. With `stdio: 'inherit'` it writes to the terminal, and returns ''. For output that must not be trimmed
 * (paths separated by NUL), use `runProgramSync('git', args, { throwOnFailure: true }).stdout`.
 *
 * @throws {ProgramError} When git fails: its message holds what git wrote, its stderr in `result.stderr`.
 * @throws {Error} If git cannot be started.
 */
export function runGitSync(
  args: readonly string[],
  options: Omit<RunProgramSyncOptions, 'throwOnFailure'> = {}
): string {
  return runProgramSync('git', args, { ...options, throwOnFailure: true }).stdout.trim()
}
