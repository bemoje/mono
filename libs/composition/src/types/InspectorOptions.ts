import type { IgnoreValuesOptions } from '../types/IgnoreValuesOptions'
import type { InspectFilter } from '../types/InspectFilter'
import type { InspectOptions } from 'util'

export interface InspectorOptions {
  inspect?: InspectOptions
  ignoreValues?: IgnoreValuesOptions
  keys?: (string | symbol)[]
  autoAddBooleanKeys?: boolean
  ignoreKeys?: (string | symbol)[]
  filters?: InspectFilter[]
}
