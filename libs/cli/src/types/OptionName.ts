import type { CamelCase } from 'type-fest'

/**
 * The name that an option is read by, which its long flag gives: each word after the first starts with a capital, and
 * the capitals of the flag are kept, as those of a word that names a variable of the environment.
 */
export type OptionName<Long extends string> = CamelCase<Long, { preserveConsecutiveUppercase: true }>
