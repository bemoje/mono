import type { CommandWithDefaults } from './CommandWithDefaults'
import type { Option } from '@bemoje/cli/Option'
import type { TObject } from '@sinclair/typebox'
import type { TSchema } from '@sinclair/typebox'
import { Type } from '@sinclair/typebox'

/**
 * The schema of the defaults that a config sets, every property of which may be left out. With `showsDefaults` it says
 * the default of each option, for an editor.
 */
export function defaultsSchemaOf(
  commands: ReadonlyMap<string, CommandWithDefaults>,
  { showsDefaults }: { showsDefaults?: boolean } = {}
): TObject {
  const properties = [...commands].map(([key, { options }]) => {
    const values = options.map((option) => {
      return [option.name, Type.Optional(valueSchemaOf(option, showsDefaults ? option.defaultValue : undefined))]
    })
    return [key, Type.Optional(Type.Object(Object.fromEntries(values), { additionalProperties: false }))]
  })
  return Type.Object(Object.fromEntries(properties), {
    description:
      'Defaults of the options, by command: each in place of that of the app. "config defaults" prints those that hold.',
    default: {},
    additionalProperties: false,
  })
}

function valueSchemaOf(option: Option, shownDefault: Option['defaultValue']): TSchema {
  const described = {
    description: option.description,
    ...(shownDefault !== undefined && { default: shownDefault }),
  }
  if (option.type === 'boolean') {
    return Type.Boolean(described)
  }
  return option.variadic
    ? Type.Array(singleValueSchemaOf(option), described)
    : singleValueSchemaOf(option, described)
}

// of one value. What is normalized is not yet so where it is written
function singleValueSchemaOf({ type, choices, normalizeValue }: Option, described: object = {}): TSchema {
  if (choices && !normalizeValue) {
    const literals = choices.map((choice) => {
      return Type.Literal(choice)
    })
    return Type.Union(literals, described)
  }
  return type === 'number' ? Type.Number(described) : Type.String(described)
}
