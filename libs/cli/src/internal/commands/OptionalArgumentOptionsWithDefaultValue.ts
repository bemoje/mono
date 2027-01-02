import type { OptionalArgumentOptions } from './OptionalArgumentOptions'
import type { SetFieldType } from 'type-fest'
import type { SetRequired } from 'type-fest'

/** What can be set for an argument that is declared as `[name]` and has a default, so that it always has a value. */
export type OptionalArgumentOptionsWithDefaultValue = SetFieldType<
  SetRequired<OptionalArgumentOptions, 'defaultValue'>,
  'defaultValue',
  string
>
