import type { OptionValueType } from './OptionValueType'

/** The type of one value of an option: a number for the type `'number'`, and else a string. */
export type OptionValueOf<T extends OptionValueType> = T extends 'number' ? number : string
