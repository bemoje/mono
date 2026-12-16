import type { RunNpmBinOptions } from '@bemoje/run/RunNpmBinOptions'
import { runNpmBin } from '@bemoje/run/runNpmBin'

/** Starts the changesets CLI: the bin of `@changesets/cli`, not the `changeset` script of the root package.json. */
export function runChangesetCli<OptionsType extends RunNpmBinOptions>(
  args: readonly string[],
  options: OptionsType
) {
  return runNpmBin('changeset', args, { ...options, of: '@changesets/cli' })
}
