import type { ConfigurableCommand } from './ConfigurableCommand'
import type { ICommand } from '@bemoje/cli/ICommand'
import type { Option } from '@bemoje/cli/Option'
import type { TObject } from '@sinclair/typebox'
import type { TSchema } from '@sinclair/typebox'
import { Type } from '@sinclair/typebox'

/**
 * The schema of the defaults that a config sets, every property of which may be left out. With `showsDefaults` it says
 * the default of each option, for an editor. With `writesLists` it says that of each list that adds to its default and
 * is written out, and no other, so that filling in the defaults writes those lists: a config holds each whole.
 */
export function defaultsSchemaOf(
  commands: ReadonlyMap<string, ConfigurableCommand>,
  { showsDefaults, writesLists }: { showsDefaults?: boolean; writesLists?: boolean } = {}
): TObject {
  const properties = [...commands].map(([key, { cmd, options }]) => {
    const isWritten = (option: Option) => {
      return writesLists && isListWrittenUnder(cmd, option)
    }
    const values = options.map((option) => {
      const isSaid = showsDefaults || isWritten(option)
      return [option.name, Type.Optional(valueSchemaOf(option, isSaid ? option.defaultValue : undefined))]
    })
    const hasLists = options.some((option) => {
      return isWritten(option) && option.defaultValue !== undefined
    })
    const part = Type.Object(Object.fromEntries(values), {
      additionalProperties: false,
      // a part that is not there is made, to hold them
      ...(hasLists && { default: {} }),
    })
    return [key, Type.Optional(part)]
  })
  return Type.Object(Object.fromEntries(properties), {
    description:
      'Defaults of the options, by command: each in place of that of the app. "config defaults" prints those that hold.',
    default: {},
    additionalProperties: false,
  })
}

// a list that adds is written under the command that declared it, and under one
// that overrides its default, which would else hold only until it is written
function isListWrittenUnder(cmd: ICommand, { addsToDefault, long, name }: Option): boolean {
  const isDeclared = cmd.options.some((option) => {
    return option.long === long
  })
  const isOverridden = cmd.optionOverrides?.some((override) => {
    return override.name === name && override.changes.defaultValue !== undefined
  })
  return !!addsToDefault && (isDeclared || !!isOverridden)
}

function valueSchemaOf(option: Option, shownDefault: Option['defaultValue']): TSchema {
  const described = {
    description: option.description,
    ...(shownDefault !== undefined && { default: shownDefault }),
  }
  if (option.type === 'boolean') {
    return Type.Boolean(described)
  }
  return option.variadic ? Type.Array(wordSchemaOf(option), described) : wordSchemaOf(option, described)
}

// of one value. What is normalized is not yet so where it is written
function wordSchemaOf({ type, choices, normalizeValue }: Option, described: object = {}): TSchema {
  if (choices && !normalizeValue) {
    const literals = choices.map((choice) => {
      return Type.Literal(choice)
    })
    return Type.Union(literals, described)
  }
  return type === 'number' ? Type.Number(described) : Type.String(described)
}
