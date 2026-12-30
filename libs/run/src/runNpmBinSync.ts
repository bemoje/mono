import type { RunNpmBinSyncOptions } from './types/RunNpmBinSyncOptions'
import type { SyncResult } from 'execa'
import { callBinOfInstalledPackage } from './internal/callBinOfInstalledPackage'
import { startChildAsRunSyncDoes } from './internal/startChildAsRunSyncDoes'

/**
 * Runs the bin of an installed package and waits for it: what the asynchronous run of it starts, run as any
 * synchronous program.
 *
 * @throws As the asynchronous run does, and as execa's synchronous method does.
 */
export function runNpmBinSync(bin: string, args?: readonly string[]): SyncResult<{}>
// No default for the options, so that a callback in them, such as a
// transform, is typed by them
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
