import type { RunPkgScriptSyncOptions } from './types/RunPkgScriptSyncOptions'
import type { SyncResult } from 'execa'
import { callPackageManagerToRunScript } from './internal/callPackageManagerToRunScript'
import { startChildAsRunSyncDoes } from './internal/startChildAsRunSyncDoes'

/**
 * Runs a script of the package.json and waits for it: what the asynchronous run of it starts, run as any synchronous
 * program.
 *
 * @throws As the asynchronous run does, and as execa's synchronous method does.
 */
export function runPkgScriptSync(script: string, args?: readonly string[]): SyncResult<{}>
// No default for the options, so that a callback in them, such as a
// transform, is typed by them
export function runPkgScriptSync<OptionsType extends RunPkgScriptSyncOptions>(
  script: string,
  args?: readonly string[],
  options?: OptionsType
): SyncResult<OptionsType>
export function runPkgScriptSync(
  script: string,
  args: readonly string[] = [],
  options: RunPkgScriptSyncOptions = {}
): unknown {
  return startChildAsRunSyncDoes(options, (execaOptions) => {
    return callPackageManagerToRunScript(script, args, execaOptions)
  })
}
