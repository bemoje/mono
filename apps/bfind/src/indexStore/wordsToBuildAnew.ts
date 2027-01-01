import type { Option } from '@bemoje/cli/Option'
import { readIndexRecipe } from './readIndexRecipe'
import { readOptions } from '@bemoje/cli/readOptions'
import { writeOptionWords } from '@bemoje/cli/writeOptionWords'

/**
 * The options that the index in `dirpath` was given, as words. Those that the options of now cannot read are dropped:
 * a build with them would fail for ever.
 */
export function wordsToBuildAnew(dirpath: string, options: readonly Option[]): string[] {
  const { given } = readOptions(readIndexRecipe(dirpath).given ?? [], options)
  return writeOptionWords(given, { longNames: true })
}
