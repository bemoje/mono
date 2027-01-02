import type { CommandWithDefaults } from './CommandWithDefaults'
import type { DefaultValues } from './DefaultValues'
import type { Option } from '@bemoje/cli/Option'
import { configuredValueOf } from './configuredValueOf'
import { defaultsKeyOf } from '../../defaultsKeyOf'
import { commandsUpToDeclaring } from './commandsUpToDeclaring'
import { isEqual } from 'es-toolkit/predicate/isEqual'
import { isPlainObject } from 'es-toolkit/predicate/isPlainObject'

type Commands = ReadonlyMap<string, CommandWithDefaults>

/**
 * The content of a config, filled in by its schema, with the lists that add to their default written out, each whole: under the command that
 * declared it, and under each one below where another default holds than the one written above it. Not where the content
 * sets the list already, there or above, as that holds there.
 */
export function withListsWritten<T extends object>(content: T, commands: Commands): T {
  const defaults = isPlainObject(content) ? (content as { defaults?: DefaultValues }).defaults : undefined
  // what is no object is a mistake, and stays as it is
  if (!isPlainObject(defaults)) {
    return content
  }
  const sections = [...commands].flatMap(([key, { cmd, options }]) => {
    const { [key]: section = {} } = defaults
    const lists = options.filter((option) => {
      const isSet = configuredValueOf(option, cmd, defaults) !== undefined
      return !isSet && hasListToWrite(option, cmd, commands)
    })
    return lists.length && isPlainObject(section) ? [[key, { ...section, ...defaultsOf(lists) }]] : []
  })
  return { ...content, defaults: { ...defaults, ...Object.fromEntries(sections) } }
}

function hasListToWrite(option: Option, cmd: CommandWithDefaults['cmd'], commands: Commands): boolean {
  const { addsToDefault, defaultValue, name } = option
  const [, ...commandsAbove] = commandsUpToDeclaring(option, cmd)
  // as it holds on the nearest command above whose part may hold it
  const optionAbove = commandsAbove
    .map((command) => {
      return commands.get(defaultsKeyOf(command))?.options.find((one) => {
        return one.name === name
      })
    })
    .find(Boolean)
  return !!addsToDefault && defaultValue !== undefined && !isEqual(defaultValue, optionAbove?.defaultValue)
}

function defaultsOf(options: readonly Option[]): Record<string, Option['defaultValue']> {
  return Object.fromEntries(
    options.map(({ name, defaultValue }) => {
      return [name, defaultValue]
    })
  )
}
