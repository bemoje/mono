import { CommandLineError } from '@bemoje/cli/CommandLineError'
import type { GivenOption } from '@bemoje/cli/GivenOption'
import type { Option } from '@bemoje/cli/Option'
import type { Presets } from '../Presets'
import type { RunContext } from '@bemoje/cli/RunContext'
import { getCommandOptions } from '@bemoje/cli/getCommandOptions'
import { readOptions } from '@bemoje/cli/readOptions'
import { writePreset } from './writePreset'

/**
 * Saves the command line of a run as the preset of the name, its options in the order they are typed: without the
 * option that saves it and those of the commands above. Throws for a command line that cannot be read, for one without
 * options, and for a word or an option that a preset cannot hold.
 */
export function saveCommandLine(
  presets: Presets,
  name: string,
  { cmd, argv, logger }: Pick<RunContext, 'cmd' | 'argv' | 'logger'>
): void {
  const given = typedOptions(presets, cmd, argv)
  if (!given.length) {
    throw new CommandLineError([`There is nothing to save as the preset ${name}: type its options too.`])
  }
  writePreset(presets, name, given, logger)
}

// what a preset may hold is kept, also of a command above, as --debug is not
function typedOptions(presets: Presets, cmd: RunContext['cmd'], argv: readonly string[]): GivenOption[] {
  const { given, bareWords, errors } = readOptions(argv, getCommandOptions(cmd))
  const isHeld = ({ option }: GivenOption) => {
    return option.long === 'presets' || hasLongName(presets.settings.options, option.long)
  }
  const notHeld = given.filter((entry) => {
    const { long } = entry.option
    return long !== 'save-preset' && hasLongName(cmd.options, long) && !isHeld(entry)
  })
  const refused = [
    ...bareWords,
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

function hasLongName(options: readonly Option[], long: string): boolean {
  return options.some((option) => {
    return option.long === long
  })
}
