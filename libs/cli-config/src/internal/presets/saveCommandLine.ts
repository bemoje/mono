import { CommandLineError } from '@bemoje/cli/CommandLineError'
import type { GivenOption } from '@bemoje/cli/GivenOption'
import type { KeptPresets } from './KeptPresets'
import type { Option } from '@bemoje/cli/Option'
import type { RunContext } from '@bemoje/cli/RunContext'
import { getCommandOptions } from '@bemoje/cli/getCommandOptions'
import { isConfigurable } from '@bemoje/cli/isConfigurable'
import { presetOptionsOf } from './presetOptionsOf'
import { readOptions } from '@bemoje/cli/readOptions'
import { writePreset } from './writePreset'

/**
 * Saves the command line of a run as the preset of the name, its options in the order they are typed: without the
 * option that saves it and those of the commands above. Throws for a command line that cannot be read, for one without
 * options, and for a word or an option that a preset cannot hold.
 */
export function saveCommandLine(
  kept: KeptPresets,
  name: string,
  { cmd, argv, logger }: Pick<RunContext, 'cmd' | 'argv' | 'logger'>
): void {
  const given = typedOptions(kept, cmd, argv)
  if (!given.length) {
    throw new CommandLineError([`There is nothing to save as the preset ${name}: type its options too.`])
  }
  writePreset(kept, name, given, logger)
}

function typedOptions(
  { command, setting }: KeptPresets,
  cmd: RunContext['cmd'],
  argv: readonly string[]
): GivenOption[] {
  const held = presetOptionsOf(command)
  const names = Object.keys(setting.read())
  const { given, unroutedArguments, errors } = readOptions(argv, withNamesAsChoices(getCommandOptions(cmd), names))
  // a command below that of the presets may hide one of theirs from the config
  const isHeld = ({ option }: GivenOption) => {
    return isConfigurable(option) && hasLongName(held, option.long)
  }
  const notHeld = given.filter((entry) => {
    const { long } = entry.option
    const isOfThese = hasLongName(cmd.options, long) || hasLongName(held, long)
    return long !== 'save-preset' && isOfThese && !isHeld(entry)
  })
  const refused = [
    ...unroutedArguments,
    ...notHeld.map(({ rawName }) => {
      return rawName
    }),
  ]
  const problems = [
    ...errors.map(({ message }) => {
      return message
    }),
    ...refused.map((word) => {
      return `A preset cannot hold ${word}`
    }),
  ]
  if (problems.length) {
    throw new CommandLineError(problems)
  }
  return given.filter(isHeld)
}

// so that a name that is no preset is refused with the other problems
function withNamesAsChoices(options: readonly Option[], names: string[]): Option[] {
  return options.map((option) => {
    return option.long === 'presets' && names.length ? { ...option, choices: names } : option
  })
}

function hasLongName(options: readonly Option[], long: string): boolean {
  return options.some((option) => {
    return option.long === long
  })
}
