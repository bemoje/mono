import type { AllUnionFields } from 'type-fest'
import type { OptionalArgumentOptions } from './OptionalArgumentOptions'
import type { OptionalArgumentOptionsWithDefaultValue } from './OptionalArgumentOptionsWithDefaultValue'
import type { OptionalVariadicArgumentOptions } from './OptionalVariadicArgumentOptions'
import type { RequiredArgumentOptions } from './RequiredArgumentOptions'
import type { RequiredVariadicArgumentOptions } from './RequiredVariadicArgumentOptions'

/** Union of all addArgument options types */
export type ArgumentOptions = AllUnionFields<
  | RequiredArgumentOptions
  | OptionalArgumentOptions
  | OptionalArgumentOptionsWithDefaultValue
  | RequiredVariadicArgumentOptions
  | OptionalVariadicArgumentOptions
>
