import type { ICommand } from './types/ICommand'
import type { Option } from './types/Option'
import { applyOverrides } from './internal/options/applyOverrides'
import { collectFromRoot } from './internal/commands/collectFromRoot'
import { withAddedOption } from './internal/options/withAddedOption'
import { withBuiltinOption } from './internal/options/withBuiltinOption'

/**
 * List the options that a command has: those that it declares and those that it inherits, as its command line is parsed
 * with them. The options of the root come first.
 *
 * Each option has the changes that were made by overrides on the command or on a command above it.
 *
 * A built-in option, such as `--help`, gives way to an option of your own. It is left out when your option has the same
 * long flag, and it loses its short flag when your option has the same one. The option of the command above does not
 * change: the list has a copy.
 */
export function getCommandOptions(cmd: ICommand): Option[] {
  const added = collectFromRoot(cmd, ({ options }) => {
    return options
  })
  const applying = added.reduce<Option[]>((options, option) => {
    return option.builtin ? withBuiltinOption(options, option) : withAddedOption(options, option)
  }, [])
  return applying.map((option) => {
    return applyOverrides(option, cmd)
  })
}
