import type { Argument } from './Argument'
import type { Example } from './Example'
import type { Option } from './Option'
import type { OptionOverride } from './OptionOverride'
import type { ValueSource } from './ValueSource'

/**
 * A command as it is read: what the help, the parser and the helpers that walk the tree of commands take. Any command
 * is one, whatever its typed arguments, options and action, which make two command types unassignable.
 */
// eslint-disable-next-line bemoje/no-data-interface -- a class implements it
export interface ICommand {
  /** the command above it; undefined for the root */
  readonly parent?: ICommand
  /** the name it is called by */
  name: string
  /** other names it is called by */
  aliases: string[]
  /** semver string shown by --version */
  version?: string
  /** one line: shown in command lists, and first in its help */
  summary?: string
  /** what more there is to say, shown after the summary in its help */
  description: string
  /** its examples, each what follows its name path on the command line */
  examples: Example[]
  /** whether help listings leave it out */
  hideFromHelp?: boolean
  /** the group it is listed under in the help of its parent */
  group?: string
  /** the name of the subcommand that runs a command line which names none */
  defaultCommand?: string
  /** whether the first option it does not know begins its arguments */
  unknownOptionsAsArguments?: boolean
  /** whether its first argument ends its options */
  firstArgumentEndsOptions?: boolean
  /** its positional arguments */
  arguments: Argument[]
  /** the options added to it, without those it inherits */
  options: Option[]
  /** what it changes of options it has, for itself and for those below it, in the order made */
  optionOverrides?: OptionOverride[]
  /** where the values of its options, and of those below it, come from when they are not typed, in their order */
  readonly valueSources: readonly ValueSource[]
  /** its subcommands, by name */
  commands: { [name: string]: ICommand }
}
