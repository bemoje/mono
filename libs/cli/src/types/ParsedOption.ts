import type { Option } from './Option'

/**
 * One option that the user typed, matched to the option that the command declares.
 *
 * `--ext ts md` is one parsed option: its `option` is the declared `--ext`, and its `values` are `['ts', 'md']`.
 */
export type ParsedOption = {
  /** The option that the command declares. */
  option: Option
  /** The flag that was typed, without its value: `-e`, `--ext` or `--no-color`. */
  rawName: string
  /** Whether the option is turned off, as `--no-color` does. */
  isNegated: boolean
  /**
   * The typed values, as text and already normalized. It is empty for a flag, and for an option that was typed without
   * a value.
   */
  values: string[]
}
