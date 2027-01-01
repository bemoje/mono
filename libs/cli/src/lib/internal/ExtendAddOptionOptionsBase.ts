import type { Option } from '../../types/Option'
import type { Simplify } from 'type-fest'

type OptionOptionsBase = Omit<
  Option,
  | 'name'
  | 'required'
  | 'variadic'
  | 'type'
  | 'argName'
  | 'short'
  | 'long'
  | 'flags'
  | 'builtin'
  | 'implicitValue'
  | 'takesBareWords'
  | 'normalizeValue'
  | 'defaultValue'
  | 'choices'
  | 'addsToDefault'
>

/** The options of an option, with the fields that only some kinds of option take */
export type ExtendAddOptionOptionsBase<T extends object = object> = Simplify<OptionOptionsBase & T>
