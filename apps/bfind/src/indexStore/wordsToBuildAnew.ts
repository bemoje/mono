import type { Option } from '@bemoje/cli/Option'
import { readIndexRecipe } from './readIndexRecipe'
import { parseOptions } from '@bemoje/cli/parseOptions'
import { toArgv } from '@bemoje/cli/toArgv'

/**
 * The options that the index in `dirpath` was given, as words. Those that the options of now cannot read are dropped:
 * a build with them would fail for ever.
 */
export function wordsToBuildAnew(dirpath: string, options: readonly Option[]): string[] {
  const { options: given } = parseOptions(readIndexRecipe(dirpath).given ?? [], options)
  // a build takes no arguments
  return toArgv({ options: given, args: [] }, { longNames: true })
}
