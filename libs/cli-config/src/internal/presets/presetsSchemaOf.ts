import { PRESET_NAME_PATTERN } from './PRESET_NAME_PATTERN'
import type { TObject } from '@sinclair/typebox'
import { Type } from '@sinclair/typebox'

/**
 * Creates the schema of the presets in a config: a section for each command that takes presets, by the key of the
 * command. Every section may be left out.
 */
export function presetsSchemaOf(commands: ReadonlyMap<string, unknown>): TObject {
  const section = Type.Record(Type.String({ pattern: PRESET_NAME_PATTERN }), Type.String(), {
    additionalProperties: false,
  })
  const sections = [...commands.keys()].map((key) => {
    return [key, Type.Optional(section)]
  })
  return Type.Object(Object.fromEntries(sections), {
    description:
      'Presets, by command and name. Each is one line of options and arguments ("--ext md"), which count as if they were typed where -p <name> is.',
    default: {},
    additionalProperties: false,
  })
}
