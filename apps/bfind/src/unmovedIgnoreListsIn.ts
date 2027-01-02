import type { ConfigMistake } from '@bemoje/cli-config/ConfigMistake'
import type { ICommand } from '@bemoje/cli/ICommand'
import { defaultsKeyOf } from '@bemoje/cli-config/defaultsKeyOf'
import { movedIgnoreListsOf } from './movedIgnoreListsOf'

/** What is wrong with the ignore lists of a config of before that is not moved: why each stands in the way. */
export function unmovedIgnoreListsIn(
  {
    unmovedIgnoreLists,
  }: {
    defaults?: unknown
    unmovedIgnoreLists?: { lists: Readonly<Record<string, unknown>>; namesAtTop: readonly string[] }
  },
  { cli }: { cli: ICommand }
): ConfigMistake[] {
  if (!unmovedIgnoreLists) {
    return []
  }
  const key = defaultsKeyOf(cli.commands.index)
  const { lists, namesAtTop } = unmovedIgnoreLists
  return movedIgnoreListsOf(lists, { namesAtTop }).problems.map(({ list, problem }) => {
    return { place: ['defaults', key, list], message: problem }
  })
}
