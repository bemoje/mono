import { PRESET_NAME_PATTERN } from './internal/PRESET_NAME_PATTERN'
import type { TRecord } from '@sinclair/typebox'
import type { TString } from '@sinclair/typebox'
import { Type } from '@sinclair/typebox'

/** The settings of the presets, to spread into the object schema of the config of an app. */
export const presetSettings: { presets: TRecord<TString, TString>; defaultPreset: TString } = {
  presets: Type.Record(Type.String({ pattern: PRESET_NAME_PATTERN }), Type.String(), {
    description:
      'Presets, by name: options and their values in one line ("--ext md"), read where -p <name> is typed, as if they were typed there.',
    default: {},
    additionalProperties: false,
  }),
  defaultPreset: Type.String({
    description:
      'Options and their values, as a preset has them, that every run starts from: what is typed wins over them. Empty: nothing.',
    default: '',
  }),
}
