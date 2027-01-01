import type { ConfigMistake } from '@bemoje/cli-config/ConfigMistake'
import type { ICommand } from '@bemoje/cli/ICommand'
import { defaultsKeyOf } from '@bemoje/cli-config/defaultsKeyOf'
import { movedIgnoreListsOf } from './movedIgnoreListsOf'

/** What is wrong with the ignore lists of a config of before that is not moved: why each stands in the way. */
export function unmovedIgnoreListsIn(
  { unmovedIgnoreLists }: { defaults?: unknown; unmovedIgnoreLists?: Readonly<Record<string, unknown>> },
  { cli }: { cli: ICommand }
): ConfigMistake[] {
  if (!unmovedIgnoreLists) {
    return []
  }
  const key = defaultsKeyOf(cli.commands.index)
  return movedIgnoreListsOf(unmovedIgnoreLists).problems.map(({ list, problem }) => {
    return { place: ['defaults', key, list], problem }
  })
}
