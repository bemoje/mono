import type { RunPkgScriptSyncOptions } from './types/RunPkgScriptSyncOptions'
import type { SyncResult } from 'execa'
import { callPackageManagerToRunScript } from './internal/callPackageManagerToRunScript'
import { startChildAsRunSyncDoes } from './internal/startChildAsRunSyncDoes'

/**
 * Starts what `runPkgScript` starts, with `execaSync`, as `runProgramSync` does.
 *
 * @throws {Error} As `runPkgScript` does, and as `execaSync` does.
 */
export function runPkgScriptSync(script: string, args?: readonly string[]): SyncResult<{}>
// Without a default for the options, so that a callback in them (`verbose`, a transform) is typed by them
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
