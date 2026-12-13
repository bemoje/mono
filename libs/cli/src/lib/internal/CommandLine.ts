import type { Option } from '../../types/Option'

/** The words of a command line as they were read for a command, before they are checked against what it takes. */
export type CommandLine = {
  /** the options the command takes: its own and those it inherits */
  options: Option[]
  /** the value of every option: that given, else of its environment variable, else its default, else undefined */
  values: Record<string, unknown>
  /** the words that are no option, nor the value of one */
  positionals: string[]
  /** the value of each argument of the command, by its place */
  args: unknown[]
  /** the names of the options that are named in the words, negated ones too */
  given: Set<string>
  /** how each option that is named was written: `-f`, `--file`, `--no-file` */
  rawNames: Record<string, string>
  /** what is wrong with the value of an option, as one that is missing */
  valueErrors: string[]
  /** the names of the options whose value is wrong */
  invalid: Set<string>
}
