import type { ParsedInput } from '@bemoje/cli/ParsedInput'
import type { ParsedOption } from '@bemoje/cli/ParsedOption'
import type { ICommand } from '@bemoje/cli/ICommand'
import type { PresetStore } from './PresetStore'
import type { Option } from '@bemoje/cli/Option'
import { CommandLineError } from '@bemoje/cli/CommandLineError'
import { findDeclaringCommand } from '@bemoje/cli/findDeclaringCommand'
import { getCommandAndAncestors } from '@bemoje/cli/getCommandAndAncestors'
import { getCommandOptions } from '@bemoje/cli/getCommandOptions'
import { isConfigurable } from '@bemoje/cli/isConfigurable'
import { presetsOnCommand } from './presetsOnCommand'
import { parseOptions } from '@bemoje/cli/parseOptions'
import { roomForArguments } from './roomForArguments'

/**
 * The options of a command line that a preset of the command is saved with: without the option that saves it and those
 * of the root, which are of every command, and with the arguments. Throws for a command line that cannot be read, and
 * for a word or an option that a preset cannot hold.
 */
export function typedInputOf(presetStore: PresetStore, cmd: ICommand, argv: readonly string[]): ParsedInput {
  const names = Object.keys(presetsOnCommand(presetStore, cmd).lines)
  const options = withNamesAsChoices(getCommandOptions(cmd), names)
  const { options: parsed, args, errors } = parseOptions(argv, options)
  const ofThePreset = parsed.filter((entry) => {
    return !isLeftOut(entry, cmd)
  })
  const unsavable = [
    ...args.slice(roomForArguments(cmd)),
    ...ofThePreset
      .filter(({ option }) => {
        return !isConfigurable(option)
      })
      .map(({ rawName }) => {
        return rawName
      }),
  ]
  const messages = [
    ...errors.map(({ message }) => {
      return message
    }),
    ...unsavable.map((item) => {
      return `A preset cannot hold ${item}`
    }),
  ]
  if (messages.length) {
    throw new CommandLineError(messages)
  }
  return { options: ofThePreset, args }
}

function isLeftOut(entry: ParsedOption, cmd: ICommand): boolean {
  if (entry.option.long === 'save-preset') {
    return true
  }
  const root = getCommandAndAncestors(cmd).at(-1)
  return cmd !== root && findDeclaringCommand(entry.option, cmd) === root
}

// so that a name that is no preset is refused with the other problems
function withNamesAsChoices(options: readonly Option[], names: string[]): Option[] {
  return options.map((option) => {
    return option.long === 'presets' && names.length ? { ...option, choices: names } : option
  })
}
