import type { AllUnionFields } from 'type-fest'
import type { OptionalArgumentOptions } from './OptionalArgumentOptions'
import type { OptionalArgumentOptionsWithDefaultValue } from './OptionalArgumentOptionsWithDefaultValue'
import type { OptionalVariadicArgumentOptions } from './OptionalVariadicArgumentOptions'
import type { RequiredArgumentOptions } from './RequiredArgumentOptions'
import type { RequiredVariadicArgumentOptions } from './RequiredVariadicArgumentOptions'

/** What can be set for an argument of any kind: the fields of all kinds in one type. */
export type ArgumentOptions = AllUnionFields<
  | RequiredArgumentOptions
  | OptionalArgumentOptions
  | OptionalArgumentOptionsWithDefaultValue
  | RequiredVariadicArgumentOptions
  | OptionalVariadicArgumentOptions
>
