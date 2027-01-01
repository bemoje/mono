import type { Option } from './Option'

/** An option as it is named in the words, with the values given to it there. */
export type GivenOption = {
  option: Option
  /** how it was named: `-t`, `--text`, `--no-color`. A long name is in kebab-case; of routed arguments `--<long>` */
  rawName: string
  /** a flag that is named as `--no-<long>` */
  isNegated: boolean
  /** as the option keeps them. None for a flag, and for an option given without a value */
  values: string[]
}
