/**
 * The values that a command gets for its options, by the name of each option in camel case. An option without a value
 * is undefined.
 */
export type Options = Record<string, undefined | boolean | string | number | string[] | number[]>
