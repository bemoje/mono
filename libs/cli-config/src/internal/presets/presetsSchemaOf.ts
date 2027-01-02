import { PRESET_NAME_PATTERN } from './PRESET_NAME_PATTERN'
import type { TObject } from '@sinclair/typebox'
import { Type } from '@sinclair/typebox'

/** The schema of the presets in a config, by the keys of the commands that take them, each of which may be left out. */
export function presetsSchemaOf(commands: ReadonlyMap<string, unknown>): TObject {
  const section = Type.Record(Type.String({ pattern: PRESET_NAME_PATTERN }), Type.String(), {
    additionalProperties: false,
  })
  const sections = [...commands.keys()].map((key) => {
    return [key, Type.Optional(section)]
  })
  return Type.Object(Object.fromEntries(sections), {
    description:
      'Presets, by command and name: options and their values in one line ("--ext md"), read where -p <name> is typed, as if they were typed there.',
    default: {},
    additionalProperties: false,
  })
}
