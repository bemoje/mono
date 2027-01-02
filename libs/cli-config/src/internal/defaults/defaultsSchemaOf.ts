import type { CommandWithDefaults } from './CommandWithDefaults'
import type { Option } from '@bemoje/cli/Option'
import type { TObject } from '@sinclair/typebox'
import type { TSchema } from '@sinclair/typebox'
import { Type } from '@sinclair/typebox'

/**
 * Creates the schema of the defaults in a config: a section for each command, with a property for each of its options.
 * Every property may be left out.
 *
 * With `showsDefaults`, the schema has the default of each option, which an editor shows. Use it only for the schema
 * that is saved as a file: a validator would write these defaults into the config.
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
      'The defaults of the options, by command. Each replaces the default of the app. "config defaults" prints the default that each option has now.',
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

// this is the schema of one value. An option that normalizes its values checks
// the choices after that, so the schema lets any text through
function singleValueSchemaOf({ type, choices, normalizeValue }: Option, described: object = {}): TSchema {
  if (choices && !normalizeValue) {
    const literals = choices.map((choice) => {
      return Type.Literal(choice)
    })
    return Type.Union(literals, described)
  }
  return type === 'number' ? Type.Number(described) : Type.String(described)
}
