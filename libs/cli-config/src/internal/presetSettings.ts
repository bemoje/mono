import { PRESET_NAME_PATTERN } from './PRESET_NAME_PATTERN'
import type { TRecord } from '@sinclair/typebox'
import type { TString } from '@sinclair/typebox'
import { Type } from '@sinclair/typebox'

/** The settings of the presets, in the config of an app that takes them. */
export const presetSettings: { presets: TRecord<TString, TString> } = {
  presets: Type.Record(Type.String({ pattern: PRESET_NAME_PATTERN }), Type.String(), {
    description:
      'Presets, by name: options and their values in one line ("--ext md"), read where -p <name> is typed, as if they were typed there.',
    default: {},
    additionalProperties: false,
  }),
}
