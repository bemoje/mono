import type { RunNpmBinOptions } from '@bemoje/run/RunNpmBinOptions'
import { runNpmBin } from '@bemoje/run/runNpmBin'

/** Starts the changesets CLI: the bin of `@changesets/cli`, not the script of that name in the root manifest. */
export function runChangesetCli<OptionsType extends RunNpmBinOptions>(
  args: readonly string[],
  options: OptionsType
) {
  return runNpmBin('changeset', args, { ...options, of: '@changesets/cli' })
}
