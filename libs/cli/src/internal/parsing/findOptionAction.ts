import type { ParsedCommandLine } from './ParsedCommandLine'
import type { OptionActionHandler } from '../../types/OptionActionHandler'

/**
 * Finds the typed option with an action, such as `--help`, whose action runs in place of the action of the command.
 *
 * An option that is turned off does not count, nor does a default or a value of a value source. When several were
 * typed, the first in the options of the command counts.
 */
export function findOptionAction(
  line: ParsedCommandLine
): { name: string; action: OptionActionHandler } | undefined {
  for (const { name, action } of line.options) {
    // a flag that is off is false, and an option with a value is then undefined
    const value = line.values[name]
    const isTyped = line.parsedNames.has(name) && value !== false && value !== undefined
    if (action && isTyped) {
      return { name, action }
    }
  }
  return undefined
}
