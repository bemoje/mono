import type { Option } from './Option'

/**
 * The values that a command gets for its options, by the name of each option in camel case. An option without a value
 * is undefined.
 *
 * An {@link Option} is what a command declares, and not one of these values.
 */
export type Options = Record<string, undefined | boolean | string | number | string[] | number[]>
