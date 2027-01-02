import type { AllUnionFields } from 'type-fest'
import type { BooleanOptionOptions } from './BooleanOptionOptions'
import type { OptionValueType } from '../../types/OptionValueType'
import type { OptionalOptionOptions } from './OptionalOptionOptions'
import type { OptionalVariadicOptionOptions } from './OptionalVariadicOptionOptions'
import type { PluginApis } from '../../types/PluginApis'
import type { RequiredOptionOptions } from './RequiredOptionOptions'
import type { RequiredVariadicOptionOptions } from './RequiredVariadicOptionOptions'

/** What can be set for an option of any kind: the fields of all kinds in one type. */
export type OptionOptions<P extends PluginApis = {}> = AllUnionFields<
  | BooleanOptionOptions<P>
  | RequiredOptionOptions<OptionValueType, P>
  | OptionalOptionOptions<OptionValueType, P>
  | RequiredVariadicOptionOptions<OptionValueType, P>
  | OptionalVariadicOptionOptions<OptionValueType, P>
>
