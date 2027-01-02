import type { Option } from '../../types/Option'

/** A command line that was parsed for a command, and is not yet checked for what is missing or too much. */
export type ParsedCommandLine = {
  /** The options that the command has, declared and inherited. */
  options: Option[]
  /**
   * The value of every option, by name: typed, or else from a value source, or else the default. An unknown option is
   * in it too, when no option of the command has its name.
   */
  values: Record<string, unknown>
  /** The arguments that were typed, also more than the command declares. */
  args: readonly string[]
  /** The value of each argument that the command declares, in order. */
  argumentValues: unknown[]
  /**
   * The names of the options that were typed, or that an input transform added. An option that is turned off counts
   * too.
   */
  parsedNames: Set<string>
  /** The error message for each unknown option in `values`, by its name. */
  unknownMessages: Record<string, string>
  /**
   * The errors that were found while parsing: each option with a value that is not valid, and each unknown option that
   * is not in `values`.
   */
  valueErrors: string[]
  /** The names of the options whose value has an error. */
  invalid: Set<string>
  /** The message of the error that an input transform threw. */
  inputTransformError?: string
}
