import type { ICommand } from '@bemoje/cli/ICommand'
import { IGNORE_LISTS_SHIPPED_BEFORE } from '../IGNORE_LISTS_SHIPPED_BEFORE'
import type { IndexRecipe } from './IndexRecipe'
import { defaultOf } from '@bemoje/cli/defaultOf'
import { movedIndexWords } from '../movedIndexWords'
import { readIndexRecipe } from './readIndexRecipe'
import { readOptions } from '@bemoje/cli/readOptions'
import { writeOptionWords } from '@bemoje/cli/writeOptionWords'

// The first version of an index whose words are those of now
const FIRST_VERSION_OF_INCLUDE = 3

// The first version of an index that was built with nothing ignored by default
const FIRST_VERSION_WITHOUT_DEFAULT_IGNORES = 4

/**
 * The options that the index in `dirpath` was given, as words, those of before as those of now. Those that the options
 * of now cannot read are dropped: a build with them would fail for ever. The words of an index of before also name what
 * it left out by the defaults of then.
 */
export function wordsToBuildAnew(dirpath: string, indexCommand: ICommand): string[] {
  const recipe = readIndexRecipe(dirpath)
  const { version = 1, given: words = [] } = recipe
  // one that is still answered would end the build with what to write
  const read = readOptions(
    version < FIRST_VERSION_OF_INCLUDE ? movedIndexWords(words) : words,
    indexCommand.options.filter((option) => {
      return !option.action
    })
  )
  const ignores = ignoredByDefaultBefore(recipe, indexCommand)
  return [
    ...writeOptionWords(read.given, { longNames: true }),
    ...(ignores.length ? ['--ignore', ...ignores] : []),
  ]
}

// An index of before left out what bfind ignored by default, which its words do
// not say. A list of the config was in place of that, and says it itself
function ignoredByDefaultBefore(
  { version = 1, settings }: Partial<IndexRecipe>,
  indexCommand: ICommand
): string[] {
  if (version >= FIRST_VERSION_WITHOUT_DEFAULT_IGNORES || isIgnoreSetByConfig(indexCommand)) {
    return []
  }
  const leftOut = settings?.ignore
  return Object.values(IGNORE_LISTS_SHIPPED_BEFORE)
    .flat()
    .map((directory) => {
      return `${directory}/`
    })
    .filter((glob) => {
      // one that does not say what it left out had all of them
      return leftOut?.includes(glob) ?? true
    })
}

// A config takes the place of the default, and a variable only adds to it
function isIgnoreSetByConfig(indexCommand: ICommand): boolean {
  // there is one: every build of the index has the option
  const ignore = indexCommand.options.find(({ name }) => {
    return name === 'ignore'
  })!
  return defaultOf(ignore, indexCommand).sources.some(({ replacesDefault }) => {
    return replacesDefault
  })
}
