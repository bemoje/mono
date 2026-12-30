import type { RunProgramSyncOptions } from './types/RunProgramSyncOptions'
import type { SyncResult } from 'execa'
import { startChildAsRunSyncDoes } from './internal/startChildAsRunSyncDoes'

/**
 * Runs a program and waits for it, with execa, as an asynchronous run of a program does where execa's synchronous
 * methods have the option. Every synchronous function of run starts its target so. The child is not ended with its
 * tree, and Ctrl+C reaches it: it is in the process group of this process, on Windows in its console (`'both'` by
 * default). Except cmd code on Windows, which keeps a console of its own, where its output is UTF-8, unless Ctrl+C is
 * asked for the child.
 *
 * @throws As an asynchronous run of a program does, and as execa's synchronous method does.
 */
export function runProgramSync(program: string, args?: readonly string[]): SyncResult<{}>
// No default for the options, so that a callback in them, such as a
// transform, is typed by them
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
