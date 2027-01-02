import type { ICommand } from '@bemoje/cli/ICommand'
import { IGNORE_LISTS_SHIPPED_BEFORE } from '../IGNORE_LISTS_SHIPPED_BEFORE'
import type { IndexRecipe } from './IndexRecipe'
import { defaultOf } from '@bemoje/cli/defaultOf'
import { movedIndexWords } from '../movedIndexWords'
import { readIndexRecipe } from './readIndexRecipe'
import { parseOptions } from '@bemoje/cli/parseOptions'
import { toArgv } from '@bemoje/cli/toArgv'

// the first version of an index whose command line has the flag `--include`
const FIRST_VERSION_OF_INCLUDE = 3

// the first version of an index that was built with nothing ignored by default
const FIRST_VERSION_WITHOUT_DEFAULT_IGNORES = 4

/**
 * Gives the command line to build the index in `dirpath` anew with: the options that it was built with. Options from an
 * earlier version are rewritten, so that the index has the same files.
 *
 * An index from an earlier version left out what bfind ignored by default then, which its options do not say. Those
 * globs are added to them, unless the config has an ignore list. They stay at every later build anew, until the config
 * names what to ignore.
 *
 * An option that cannot be parsed now is left out, because every build with it would fail.
 */
export function wordsToBuildAnew(dirpath: string, indexCommand: ICommand): string[] {
  const recipe = readIndexRecipe(dirpath)
  const { options } = parseOptions(
    [...wordsOfNow(recipe), ...ignoredByDefaultWords(recipe)],
    // an option that the app no longer has would stop the build with its error
    indexCommand.options.filter((option) => {
      return !option.action
    })
  )
  const isReplaced = isReplacedByConfig(recipe, indexCommand)
  const kept = options.filter(({ option }) => {
    return !(isReplaced && option.name === 'ignoredByDefaultBefore')
  })
  // a build takes no arguments
  return toArgv({ options: kept, args: [] }, { longNames: true })
}

function wordsOfNow({ version = 1, given = [] }: Partial<IndexRecipe>): string[] {
  return version < FIRST_VERSION_OF_INCLUDE ? movedIndexWords(given) : given
}

function ignoredByDefaultWords({ version = 1, settings }: Partial<IndexRecipe>): string[] {
  if (!hadDefaultIgnores(version)) {
    return []
  }
  const leftOut = settings?.ignore
  const globs = Object.values(IGNORE_LISTS_SHIPPED_BEFORE)
    .flat()
    .map((directory) => {
      return `${directory}/`
    })
    .filter((glob) => {
      // an index that does not say what it left out had all of them
      return leftOut?.includes(glob) ?? true
    })
  return globs.length ? ['--ignored-by-default-before', ...globs] : []
}

// Whether the config has a list in place of what bfind ignored by default. An
// empty one is of a config of before that ignored nothing. Later it may be one
// that bfind wrote by itself, which says nothing of what the user wants
function isReplacedByConfig({ version = 1 }: Partial<IndexRecipe>, indexCommand: ICommand): boolean {
  // every build of the index has the option
  const ignore = indexCommand.options.find(({ name }) => {
    return name === 'ignore'
  })!
  const { value, sources } = defaultOf(ignore, indexCommand)
  // a value of a variable is only added to the default
  const isSet = sources.some(({ replacesDefault }) => {
    return replacesDefault
  })
  return isSet && (hadDefaultIgnores(version) || (value as string[]).length > 0)
}

function hadDefaultIgnores(version: number): boolean {
  return version < FIRST_VERSION_WITHOUT_DEFAULT_IGNORES
}
