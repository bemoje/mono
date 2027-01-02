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
 * Adds the default of each list that adds to its default to the content of a config. The user then sees the whole list
 * in the file, and can also take an item out of it.
 *
 * A list is added under the command that declares the option. It is also added under a command below it with another
 * default than the command above, such as a default that was overridden there. A list that the config already sets is
 * not added: neither on its command, nor on a command below the one that sets it.
 */
export function withListsWritten<T extends object>(content: T, commands: Commands): T {
  const defaults = isPlainObject(content) ? (content as { defaults?: DefaultValues }).defaults : undefined
  // defaults that are not an object are a mistake, and stay as they are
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
  // the option as the nearest command above has it, among the commands that the
  // config can set it on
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
