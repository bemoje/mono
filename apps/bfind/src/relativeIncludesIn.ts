import type { ConfigMistake } from '@bemoje/cli-config/ConfigMistake'
import type { ICommand } from '@bemoje/cli/ICommand'
import type { Option } from '@bemoje/cli/Option'
import { defaultsKeyOf } from '@bemoje/cli-config/defaultsKeyOf'
import { relativeIncludeProblems } from './util/relativeIncludeProblems'

/** What is wrong with the includes that a config sets: each that is not absolute. */
export function relativeIncludesIn(
  { defaults = {} }: { defaults?: Record<string, Record<string, Option['defaultValue']>> },
  { cli }: { cli: ICommand }
): ConfigMistake[] {
  const key = defaultsKeyOf(cli.commands.index)
  // the schema has checked that it is a list of texts
  const include = (defaults[key]?.include ?? []) as string[]
  return relativeIncludeProblems(include).map((problem) => {
    return { place: ['defaults', key, 'include'], message: problem }
  })
}
