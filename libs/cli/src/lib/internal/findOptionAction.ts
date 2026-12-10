import type { CommandLine } from './readCommandLine'
import type { OptionActionHandler } from '../../types/OptionActionHandler'

/**
 * The option with an action that is given, if any, as `--help`: its action runs in place of that of the command. An
 * option is given when it is named in the words and not negated: a default or the value of an environment variable
 * does not count.
 */
export function findOptionAction(line: CommandLine): { name: string; action: OptionActionHandler } | undefined {
  for (const { name, action } of line.options) {
    const isGiven = line.given.has(name) && line.values[name] !== false
    if (action && isGiven) {
      return { name, action }
    }
  }
  return undefined
}
