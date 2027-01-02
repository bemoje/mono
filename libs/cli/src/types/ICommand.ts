import type { Argument } from './Argument'
import type { Example } from './Example'
import type { Option } from './Option'
import type { OptionOverride } from './OptionOverride'
import type { ValueSource } from './ValueSource'
import type { Command } from '../Command'
import type { getCommandOptions } from '../getCommandOptions'

/**
 * Any command, without the types of its own arguments, options and action. Use it as the parameter type of a function
 * that works on every command.
 *
 * One {@link Command} type is rarely assignable to another, because their arguments and options differ. Each of them is
 * assignable to this type.
 */
// eslint-disable-next-line bemoje/no-data-interface -- a class implements it
export interface ICommand {
  /** The command that this one is a subcommand of. The root has none. */
  readonly parent?: ICommand
  /** The name that the command is called by. */
  name: string
  /** Other names that the command can be called by. */
  aliases: string[]
  /**
   * The version that `--version` prints. Without one, it prints the version of the nearest command above that has one.
   */
  version?: string
  /**
   * One line that says what the command does. The list of subcommands shows it, and the help of the command shows it
   * before the `description`.
   */
  summary?: string
  /**
   * What else there is to say about the command. Its first sentence is shown in the list of subcommands when there is
   * no `summary`.
   */
  description: string
  /** The examples in the help, each written without the names of the commands: `'-v in.txt'`. */
  examples: Example[]
  /** Whether the help and Tab completion leave the command out. The command can still be called. */
  hideFromHelp?: boolean
  /** The heading that the help of the parent lists the command under: `'build'` is shown as "Build Commands". */
  group?: string
  /** The name of the subcommand that runs when the command line names none. */
  defaultCommand?: string
  /** Whether the first option that the command does not know, and everything after it, are arguments. */
  unknownOptionsAsArguments?: boolean
  /** Whether everything after the first argument is an argument too, also what looks like an option. */
  firstArgumentEndsOptions?: boolean
  /** The arguments that the command declares, in order. */
  arguments: Argument[]
  /**
   * The options that were added to this command, as they were declared. Use {@link getCommandOptions} to get the
   * options that it inherits too, each with the changes of the overrides.
   */
  options: Option[]
  /**
   * The changes that the command makes to options it has, in the order they were made. They apply to the commands below
   * it too.
   */
  optionOverrides?: OptionOverride[]
  /**
   * Where to look up the options that the user did not type, in the order the sources were added. They are used for the
   * commands below this one too.
   */
  readonly valueSources: readonly ValueSource[]
  /** The subcommands, by name. */
  commands: { [name: string]: ICommand }
}
