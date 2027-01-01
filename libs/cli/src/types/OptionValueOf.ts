import type { OptionValueType } from './OptionValueType'

/** One value of an option of that type */
export type OptionValueOf<T extends OptionValueType> = T extends 'number' ? number : string
