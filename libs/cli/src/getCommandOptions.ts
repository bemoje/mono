import type { ICommand } from './types/ICommand'
import type { Option } from './types/Option'
import { applyOverrides } from './internal/options/applyOverrides'
import { getCommandAndAncestors } from './getCommandAndAncestors'
import { withAddedOption } from './internal/options/withAddedOption'
import { withoutShort } from './internal/options/withoutShort'

/**
 * Returns the options that apply to a command: its own and those it inherits, the options of the root
 * first. A built-in option (--help, --version) gives way to an option with its long name or its short flag, whichever
 * of the two was added first: it is replaced, or keeps its long name only (as a copy: the option of the ancestor is
 * not changed). Of two built-ins with one long name, the nearer counts. Each is as the overrides of the command and of
 * those above it leave it.
 */
export function getCommandOptions(cmd: ICommand): Option[] {
  const added = getCommandAndAncestors(cmd)
    .reverse()
    .flatMap((command) => {
      return command.options
    })
  const applying = added.reduce<Option[]>((options, option) => {
    return option.builtin ? withBuiltin(options, option) : withAddedOption(options, option)
  }, [])
  return applying.map((option) => {
    return applyOverrides(option, cmd)
  })
}

// a built-in option gives way to what is there
function withBuiltin(options: Option[], builtin: Option): Option[] {
  const isReplaced = options.some((option) => {
    return option.long === builtin.long && !option.builtin
  })
  if (isReplaced) {
    return options
  }
  const others = options.filter((option) => {
    return option.long !== builtin.long
  })
  const isShortTaken = others.some((option) => {
    return builtin.short !== undefined && option.short === builtin.short
  })
  return [...others, isShortTaken ? withoutShort(builtin) : builtin]
}
