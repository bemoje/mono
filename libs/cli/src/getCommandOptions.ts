import type { ICommand } from './types/ICommand'
import type { Option } from './types/Option'
import { getCommandAndAncestors } from './getCommandAndAncestors'
import { withoutShort } from './lib/internal/withoutShort'

/**
 * Returns the options that apply to a command: its own (`cmd.options`) and those it inherits, the options of the root
 * first. A built-in option (--help, --version) gives way to an option with its long name or its short flag, whichever
 * of the two was added first: it is replaced, or keeps its long name only (as a copy: the option of the ancestor is
 * not changed). Of two built-ins with one long name, the nearer counts.
 */
export function getCommandOptions(cmd: ICommand): Option[] {
  const added = getCommandAndAncestors(cmd)
    .reverse()
    .flatMap((command) => command.options)
  return added.reduce<Option[]>((options, option) => {
    return option.builtin ? withBuiltin(options, option) : withOptionOfUser(options, option)
  }, [])
}

/** The options and a built-in one, which gives way to what is there: see `getCommandOptions` */
function withBuiltin(options: Option[], builtin: Option): Option[] {
  const isReplaced = options.some((option) => option.long === builtin.long && !option.builtin)
  if (isReplaced) {
    return options
  }
  const others = options.filter((option) => option.long !== builtin.long)
  const isShortTaken = builtin.short !== undefined && others.some((option) => option.short === builtin.short)
  return [...others, isShortTaken ? withoutShort(builtin) : builtin]
}

/** The options and one that the user added, which what is there gives way to: see `getCommandOptions` */
function withOptionOfUser(options: Option[], added: Option): Option[] {
  const hasShortOfAdded = (option: Option) => added.short !== undefined && option.short === added.short
  const others = options
    .filter((option) => option.long !== added.long)
    .map((option) => (hasShortOfAdded(option) ? withoutShort(option) : option))
  return [...others, added]
}
