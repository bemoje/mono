import type { ConfigMistake } from '@bemoje/cli-config/ConfigMistake'
import type { ICommand } from '@bemoje/cli/ICommand'
import type { Option } from '@bemoje/cli/Option'
import { defaultsKeyOf } from '@bemoje/cli-config/defaultsKeyOf'
import { relativeRootdirProblems } from './util/relativeRootdirProblems'

/** What is wrong with the root directories that a config sets: each that is not absolute. */
export function relativeRootdirsIn(
  { defaults = {} }: { defaults?: Record<string, Record<string, Option['defaultValue']>> },
  { cli }: { cli: ICommand }
): ConfigMistake[] {
  const key = defaultsKeyOf(cli.commands.index)
  // the schema has checked that it is a list of texts
  const rootdirs = (defaults[key]?.rootdirs ?? []) as string[]
  return relativeRootdirProblems(rootdirs).map((problem) => {
    return { place: ['defaults', key, 'rootdirs'], message: problem }
  })
}
