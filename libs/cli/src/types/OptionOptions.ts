import type { AllUnionFields } from 'type-fest'
import type { BooleanOptionOptions } from './BooleanOptionOptions'
import type { OptionalOptionOptions } from './OptionalOptionOptions'
import type { OptionalVariadicOptionOptions } from './OptionalVariadicOptionOptions'
import type { RequiredOptionOptions } from './RequiredOptionOptions'
import type { RequiredVariadicOptionOptions } from './RequiredVariadicOptionOptions'

/** Union of all addOption options types */
export type OptionOptions = AllUnionFields<
  | BooleanOptionOptions
  | RequiredOptionOptions
  | OptionalOptionOptions
  | RequiredVariadicOptionOptions
  | OptionalVariadicOptionOptions
>
