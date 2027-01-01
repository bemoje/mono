import type { AllUnionFields } from 'type-fest'
import type { BooleanOptionOptions } from './BooleanOptionOptions'
import type { OptionValueType } from './OptionValueType'
import type { OptionalOptionOptions } from './OptionalOptionOptions'
import type { OptionalVariadicOptionOptions } from './OptionalVariadicOptionOptions'
import type { RequiredOptionOptions } from './RequiredOptionOptions'
import type { RequiredVariadicOptionOptions } from './RequiredVariadicOptionOptions'

/** The options of an option of any kind: the fields of all kinds in one */
export type OptionOptions = AllUnionFields<
  | BooleanOptionOptions
  | RequiredOptionOptions<OptionValueType>
  | OptionalOptionOptions<OptionValueType>
  | RequiredVariadicOptionOptions<OptionValueType>
  | OptionalVariadicOptionOptions<OptionValueType>
>
