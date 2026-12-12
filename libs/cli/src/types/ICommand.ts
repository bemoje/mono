import type { Argument } from './Argument'
import type { Example } from './Example'
import type { Option } from './Option'

/** Complete command configuration including all properties and substructures */
export interface ICommand {
  /** Parent command if this is a subcommand */
  readonly parent?: ICommand
  /** Command name used for invocation */
  name: string
  /** Alternative names for this command */
  aliases: string[]
  /** Optional version string */
  version?: string
  /** Full command description */
  description: string
  /** Brief single-line description */
  summary?: string
  /** Examples of the command, each what follows its name path on the command line */
  examples: Example[]
  /** Whether command should be hidden from help */
  hidden?: boolean
  /** Group name for organizing commands in help */
  group?: string
  /** Positional arguments */
  arguments: Argument[]
  /** Named options/flags */
  options: Option[]
  /** Child subcommands */
  commands: { [name: string]: ICommand }
}
