import type { Option } from '../../types/Option'

/** The words of a command line as they were read for a command, before they are checked against what it takes. */
export type ParsedCommandLine = {
  /** the options the command takes: its own and those it inherits */
  options: Option[]
  /** the value of every option: that given, else that of its value sources, else its default, else undefined */
  values: Record<string, unknown>
  /** the words that are no option, nor the value of one */
  args: readonly string[]
  /** the value of each argument of the command, by its place */
  argumentValues: unknown[]
  /** the names of the options that are given, flags that are turned off too */
  parsedNames: Set<string>
  /** what is said of each option that the command does not know and that is among the values, by its name */
  unknownMessages: Record<string, string>
  /** what is wrong with the words: the value of an option, and an unknown option that is not among the values */
  valueErrors: string[]
  /** the names of the options whose value is wrong */
  invalid: Set<string>
  /** what an input transform threw */
  inputTransformError?: string
}
