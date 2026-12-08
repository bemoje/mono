import type { Option } from '../../types/Option'
import type { Simplify } from 'type-fest'

/** Base type for addOption options, extended by specific boolean/string and required/optional and variadic/non-variadic option types */
type OptionOptionsBase = Omit<
  Option,
  'name' | 'required' | 'variadic' | 'type' | 'argName' | 'short' | 'long' | 'flags' | 'builtin' | 'implicitValue'
>

/** Helper type to extend base addOption options with specific fields for different option types */
export type ExtendAddOptionOptionsBase<T extends object = object> = Simplify<OptionOptionsBase & T>
