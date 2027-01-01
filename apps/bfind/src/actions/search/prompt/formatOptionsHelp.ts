import type { Argument } from '@bemoje/cli/Argument'
import { Help } from '@bemoje/cli/Help'
import type { ICommand } from '@bemoje/cli/ICommand'
import type { Option } from '@bemoje/cli/Option'
import colors from 'ansi-colors'

type HelpLayout = {
  width: number
  /** the line of the default preset, listed below the arguments unless empty */
  defaultPreset?: string
}

/**
 * The arguments of `cmd` and `options`, each with its description, wrapped to the width: as its help lists them. An
 * argument with choices, as the presets, has all of them in place of its description, in a magenta that the
 * dim of the prompt's footer does not weaken.
 */
export function formatOptionsHelp(
  cmd: ICommand,
  options: readonly Option[],
  { width, defaultPreset }: HelpLayout
): string {
  const help = new Help(cmd)
  help.helpWidth = width
  const byDefault = defaultPreset
    ? [['defaultPreset', `In every search: ${defaultPreset} (bfind presets default)`]]
    : []
  const items = [
    ...cmd.arguments.map((argument) => {
      return [help.argumentTerm(argument), argumentText(help, argument)]
    }),
    ...byDefault,
    ...options.map((option) => {
      return [help.optionTerm(option, options), help.optionDescription(option)]
    }),
  ]
  const termWidth = Math.max(
    ...items.map(([term]) => {
      return term.length
    })
  )
  return items
    .map(([term, description]) => {
      return help.formatItem(term, termWidth, description)
    })
    .join('\n')
}

// Normal intensity and magenta, as one code: the prompt dims its footer, where
// this shows, and puts the dim back after a code that only ends it
const FULL_STRENGTH_MAGENTA = '\u001B[22;35m'

// The names are what is to be remembered. Each is colored by itself: the prompt
// draws a bar on each line, which ends a color that goes on to the next
function argumentText(help: Help, argument: Argument): string {
  const names = argument.choices?.map((choice) => {
    return colors.enabled ? FULL_STRENGTH_MAGENTA + choice + colors.styles.magenta.close : choice
  })
  return names?.join(' ') ?? help.argumentDescription(argument)
}
