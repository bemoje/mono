import type { Argument } from '../../types/Argument'
import type { Simplify } from 'type-fest'

type ArgumentOptionsBase = Omit<
  Argument,
  'name' | 'required' | 'variadic' | 'usage' | 'defaultValue' | 'defaultValueDescription'
>

/** What can be set for every kind of argument, together with the fields `T` that only one kind has. */
export type ExtendArgumentOptionsBase<T extends object = object> = Simplify<ArgumentOptionsBase & T>
