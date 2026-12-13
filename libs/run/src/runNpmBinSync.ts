import type { RunNpmBinSyncOptions } from './types/RunNpmBinSyncOptions'
import type { SyncResult } from 'execa'
import { callBinOfInstalledPackage } from './internal/callBinOfInstalledPackage'
import { startChildAsRunSyncDoes } from './internal/startChildAsRunSyncDoes'

/**
 * Starts what `runNpmBin` starts, with `execaSync`, as `runProgramSync` does.
 *
 * @throws {Error} As `runNpmBin` does, and as `execaSync` does.
 */
export function runNpmBinSync(bin: string, args?: readonly string[]): SyncResult<{}>
// Without a default for the options, so that a callback in them (`verbose`, a transform) is typed by them
export function runNpmBinSync<OptionsType extends RunNpmBinSyncOptions>(
  bin: string,
  args?: readonly string[],
  options?: OptionsType
): SyncResult<OptionsType>
export function runNpmBinSync(
  bin: string,
  args: readonly string[] = [],
  options: RunNpmBinSyncOptions = {}
): unknown {
  const { of, ...syncOptions } = options
  return startChildAsRunSyncDoes(syncOptions, (execaOptions) => {
    return callBinOfInstalledPackage(bin, of ?? bin, args, execaOptions)
  })
}
