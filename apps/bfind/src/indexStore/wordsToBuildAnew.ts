import type { Option } from '@bemoje/cli/Option'
import { movedIndexWords } from '../movedIndexWords'
import { readIndexRecipe } from './readIndexRecipe'
import { readOptions } from '@bemoje/cli/readOptions'
import { writeOptionWords } from '@bemoje/cli/writeOptionWords'

// The first version of an index whose words are those of now
const FIRST_VERSION_OF_INCLUDE = 3

/**
 * The options that the index in `dirpath` was given, as words, those of before as those of now. Those that the options
 * of now cannot read are dropped: a build with them would fail for ever.
 */
export function wordsToBuildAnew(dirpath: string, options: readonly Option[]): string[] {
  const { version = 1, given: words = [] } = readIndexRecipe(dirpath)
  // one that is still answered would end the build with what to write
  const read = readOptions(
    version < FIRST_VERSION_OF_INCLUDE ? movedIndexWords(words) : words,
    options.filter((option) => {
      return !option.action
    })
  )
  return writeOptionWords(read.given, { longNames: true })
}
