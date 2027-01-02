import type { ICommand } from '@bemoje/cli/ICommand'
import type { IndexSettings } from './IndexSettings'
import type { ParsedOption } from '@bemoje/cli/ParsedOption'
import { expandedByPresets } from './expandedByPresets'
import { indexOptionsOf } from './indexOptionsOf'
import { optionValuesOf } from '@bemoje/cli/optionValuesOf'

/**
 * What an index is built with when nothing is said: what the options of the command that builds it have then, by the
 * presets of the default of `--presets` too.
 */
export function indexDefaultsOf(cmd: ICommand): IndexSettings {
  const options = indexOptionsOf(cmd)
  const ofPresets = namedByDefault(cmd).filter(({ option }) => {
    return options.some(({ name }) => {
      return name === option.name
    })
  })
  // the cast holds: the options are those the type is made of
  return optionValuesOf(ofPresets, { defaultsOf: { cmd, options } }) as IndexSettings
}

// None of a default that cannot be read: a build says why, and a search goes on
// with the index there is
function namedByDefault(cmd: ICommand): readonly ParsedOption[] {
  try {
    return expandedByPresets(cmd, [])
  } catch {
    return []
  }
}
