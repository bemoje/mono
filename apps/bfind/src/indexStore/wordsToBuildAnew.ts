import type { Option } from '@bemoje/cli/Option'
import { movedIndexWords } from '../movedIndexWords'
import { readIndexRecipe } from './readIndexRecipe'
import { parseOptions } from '@bemoje/cli/parseOptions'
import { toArgv } from '@bemoje/cli/toArgv'

// the first version of an index whose command line has the flag `--include`
const FIRST_VERSION_OF_INCLUDE = 3

/**
 * Gives the command line to build the index in `dirpath` anew with: the options that it was built with. Options from an
 * earlier version are rewritten, so that the index has the same files.
 *
 * An option that cannot be parsed now is left out, because every build with it would fail.
 */
export function wordsToBuildAnew(dirpath: string, options: readonly Option[]): string[] {
  const { version = 1, given: words = [] } = readIndexRecipe(dirpath)
  // an option that the app no longer has would stop the build with its error
  const { options: given } = parseOptions(
    version < FIRST_VERSION_OF_INCLUDE ? movedIndexWords(words) : words,
    options.filter((option) => {
      return !option.action
    })
  )
  // a build takes no arguments
  return toArgv({ options: given, args: [] }, { longNames: true })
}
