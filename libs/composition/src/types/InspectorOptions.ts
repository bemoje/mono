import type { IgnoreValuesOptions } from './IgnoreValuesOptions'
import type { InspectFilter } from './InspectFilter'
import type { InspectOptions } from 'util'

export interface InspectorOptions {
  inspect?: InspectOptions
  ignoreValues?: IgnoreValuesOptions
  keys?: (string | symbol)[]
  autoAddBooleanKeys?: boolean
  ignoreKeys?: (string | symbol)[]
  filters?: InspectFilter[]
}
