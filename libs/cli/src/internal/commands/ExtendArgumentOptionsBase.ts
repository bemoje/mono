import type { Argument } from '../../types/Argument'
import type { Simplify } from 'type-fest'

type ArgumentOptionsBase = Omit<
  Argument,
  'name' | 'required' | 'variadic' | 'usage' | 'defaultValue' | 'defaultValueDescription'
>

/** The options of an argument, with the fields that only some kinds of argument take */
export type ExtendArgumentOptionsBase<T extends object = object> = Simplify<ArgumentOptionsBase & T>
