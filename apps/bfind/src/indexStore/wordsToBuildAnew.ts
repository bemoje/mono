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
 * earlier version are rewritten, so that the index has the same files. That also adds the globs that bfind ignored by
 * default then, which the options of such an index do not name.
 *
 * An option that cannot be parsed now is left out, because every build with it would fail.
 */
export function wordsToBuildAnew(dirpath: string, indexCommand: ICommand): string[] {
  const recipe = readIndexRecipe(dirpath)
  const { version = 1, given: words = [] } = recipe
  // an option that the app no longer has would stop the build with its error
  const { options } = parseOptions(
    version < FIRST_VERSION_OF_INCLUDE ? movedIndexWords(words) : words,
    indexCommand.options.filter((option) => {
      return !option.action
    })
  )
  const ignores = ignoredByDefaultBefore(recipe, indexCommand)
  return [
    // a build takes no arguments
    ...toArgv({ options, args: [] }, { longNames: true }),
    ...(ignores.length ? ['--ignore', ...ignores] : []),
  ]
}

// This gives what an index from an earlier version left out because bfind
// ignored it by default. A list in the config replaced that default, and it
// still does, so there is nothing to add then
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
      // an index that does not say what it left out had all of them
      return leftOut?.includes(glob) ?? true
    })
}

// A value of the config replaces the default of the option, and a value of a
// variable is only added to it
function isIgnoreSetByConfig(indexCommand: ICommand): boolean {
  // every build of the index has the option
  const ignore = indexCommand.options.find(({ name }) => {
    return name === 'ignore'
  })!
  return defaultOf(ignore, indexCommand).sources.some(({ replacesDefault }) => {
    return replacesDefault
  })
}
