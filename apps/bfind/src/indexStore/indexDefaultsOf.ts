import type { IndexSettings } from './IndexSettings'
import type { Option } from '@bemoje/cli/Option'
import { optionValuesOf } from '@bemoje/cli/optionValuesOf'

/** What an index is built with when nothing is said: the defaults of the options, and the case of the config. */
export function indexDefaultsOf(
  options: readonly Option[],
  { caseInsensitive }: Pick<IndexSettings, 'caseInsensitive'>
): IndexSettings {
  // the cast holds: the options are those the type is made of
  return { ...optionValuesOf([], { defaultsOf: options }), caseInsensitive } as IndexSettings
}
