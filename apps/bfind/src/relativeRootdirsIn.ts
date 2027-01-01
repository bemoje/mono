import type { ConfigMistake } from '@bemoje/cli-config/ConfigMistake'
import type { ICommand } from '@bemoje/cli/ICommand'
import type { Option } from '@bemoje/cli/Option'
import { defaultsKeyOf } from '@bemoje/cli-config/defaultsKeyOf'
import { isAbsoluteGlob } from './util/isAbsoluteGlob'
import { isWindows } from '@bemoje/os/isWindows'

const ABSOLUTE_EXAMPLE = isWindows() ? 'C:/repos' : '/home/me/repos'

/**
 * What is wrong with the root directories that a config sets: each that is not absolute, as it would be another
 * directory for each search that builds the index.
 */
export function relativeRootdirsIn(
  { defaults = {} }: { defaults?: Record<string, Record<string, Option['defaultValue']>> },
  { cli }: { cli: ICommand }
): ConfigMistake[] {
  const key = defaultsKeyOf(cli.commands.index)
  // the schema has checked that it is a list of texts
  const rootdirs = (defaults[key]?.rootdirs ?? []) as string[]
  return rootdirs
    .filter((rootdir) => {
      return !isAbsoluteGlob(rootdir)
    })
    .map((rootdir) => {
      const problem = `Got \`${rootdir}\`. Write it absolute, as ${ABSOLUTE_EXAMPLE}.`
      return { place: ['defaults', key, 'rootdirs'], problem }
    })
}
