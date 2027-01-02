import type { ICommand } from '@bemoje/cli/ICommand'
import type { Option } from '@bemoje/cli/Option'

// Options that say how the search is started. The prompt does not read them
const START_OPTION_NAMES: ReadonlySet<string> = new Set(['last', 'savePreset', 'reindexAfterMinutes'])

/**
 * The options of a search that the prompt reads: not the builtin ones, those that are gone nor those that say how it is
 * started.
 */
export function promptOptionsOf(cmd: ICommand): Option[] {
  return cmd.options.filter((option) => {
    return !option.builtin && !option.action && !START_OPTION_NAMES.has(option.name)
  })
}
