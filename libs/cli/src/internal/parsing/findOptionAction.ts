import type { ParsedCommandLine } from './ParsedCommandLine'
import type { OptionActionHandler } from '../../types/OptionActionHandler'

/**
 * The option with an action that is given, if any, as `--help`: its action runs in place of that of the command. An
 * option is given when it is named in the words and not negated: a default or the value of a value source does not
 * count.
 */
export function findOptionAction(
  line: ParsedCommandLine
): { name: string; action: OptionActionHandler } | undefined {
  for (const { name, action } of line.options) {
    // off: false for a flag, undefined for an option with a value
    const value = line.values[name]
    const isTyped = line.parsedNames.has(name) && value !== false && value !== undefined
    if (action && isTyped) {
      return { name, action }
    }
  }
  return undefined
}
