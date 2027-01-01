import type { ICommand } from '@bemoje/cli/ICommand'
import type { IndexSettings } from './IndexSettings'
import { indexOptionsOf } from './indexOptionsOf'
import { optionValuesOf } from '@bemoje/cli/optionValuesOf'

/** What an index is built with when nothing is said: what the options of the command that builds it have then. */
export function indexDefaultsOf(cmd: ICommand): IndexSettings {
  // the cast holds: the options are those the type is made of
  return optionValuesOf([], { defaultsOf: { cmd, options: indexOptionsOf(cmd) } }) as IndexSettings
}
