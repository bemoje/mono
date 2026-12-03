import type { OptionalArgumentOptions } from './OptionalArgumentOptions'
import type { SetFieldType } from 'type-fest'
import type { SetRequired } from 'type-fest'

/** Optional positional argument with required string default. Usage: `[name]` */
export type OptionalArgumentOptionsWithDefaultValue = SetFieldType<
  SetRequired<OptionalArgumentOptions, 'defaultValue'>,
  'defaultValue',
  string
>
