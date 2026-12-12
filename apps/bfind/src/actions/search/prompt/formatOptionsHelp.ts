import { Help } from '@bemoje/cli/Help'
import type { ICommand } from '@bemoje/cli/ICommand'
import type { Option } from '@bemoje/cli/Option'

/** The arguments of `cmd` and `options`, each with its description, wrapped to `width`: as its help lists them. */
export function formatOptionsHelp(cmd: ICommand, options: Option[], width: number): string {
  const help = new Help(cmd)
  help.helpWidth = width
  const items = [
    ...cmd.arguments.map((argument) => {
      return [help.argumentTerm(argument), help.argumentDescription(argument)]
    }),
    ...options.map((option) => {
      return [help.optionTerm(option), help.optionDescription(option)]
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
