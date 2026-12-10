import type { Argument } from '../../types/Argument'
import type { Simplify } from 'type-fest'

/** Base type for addArgument options, extended by specific required/optional and variadic/non-variadic argument option types */
type ArgumentOptionsBase = Omit<
  Argument,
  'name' | 'required' | 'variadic' | 'usage' | 'defaultValue' | 'defaultValueDescription'
>

/** Helper type to extend base addArgument options with specific fields for different argument types */
export type ExtendArgumentOptionsBase<T extends object = object> = Simplify<ArgumentOptionsBase & T>
