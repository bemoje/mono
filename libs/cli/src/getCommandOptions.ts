import type { ICommand } from './types/ICommand'
import type { Option } from './types/Option'
import { applyOverrides } from './internal/options/applyOverrides'
import { commandsFromRoot } from './internal/commands/commandsFromRoot'
import { withAddedOption } from './internal/options/withAddedOption'
import { withBuiltinOption } from './internal/options/withBuiltinOption'

/**
 * Returns the options that apply to a command: its own and those it inherits, the options of the root
 * first. A built-in option (--help, --version) gives way to an option with its long name or its short flag, whichever
 * of the two was added first: it is replaced, or keeps its long name only (as a copy: the option of the ancestor is
 * not changed). Of two built-ins with one long name, the nearer counts. Each is as the overrides of the command and of
 * those above it leave it.
 */
export function getCommandOptions(cmd: ICommand): Option[] {
  const added = commandsFromRoot(cmd).flatMap(({ options }) => {
    return options
  })
  const applying = added.reduce<Option[]>((options, option) => {
    return option.builtin ? withBuiltinOption(options, option) : withAddedOption(options, option)
  }, [])
  return applying.map((option) => {
    return applyOverrides(option, cmd)
  })
}
