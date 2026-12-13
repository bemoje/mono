import type { RunProgramSyncOptions } from './types/RunProgramSyncOptions'
import type { SyncResult } from 'execa'
import { startChildAsRunSyncDoes } from './internal/startChildAsRunSyncDoes'

/**
 * Starts a program with `execaSync`, as `runProgram` does with execa, where execa's synchronous methods have the
 * option. Every synchronous function of run starts its target so. The child is not ended with its tree, and Ctrl+C
 * reaches it: it is in the process group of this process, on Windows in its console (`'both'` by default). Except cmd
 * code on Windows, which keeps a console of its own, where its output is UTF-8, unless `ctrlC` asks for the child.
 *
 * @throws {Error} As `runProgram` does, and as `execaSync` does.
 */
export function runProgramSync(program: string, args?: readonly string[]): SyncResult<{}>
// Without a default for the options, so that a callback in them (`verbose`, a transform) is typed by them
export function runProgramSync<OptionsType extends RunProgramSyncOptions>(
  program: string,
  args?: readonly string[],
  options?: OptionsType
): SyncResult<OptionsType>
export function runProgramSync(
  program: string,
  args: readonly string[] = [],
  options: RunProgramSyncOptions = {}
): unknown {
  return startChildAsRunSyncDoes(options, (execaOptions) => {
    return { file: program, fileArguments: args, options: execaOptions }
  })
}
