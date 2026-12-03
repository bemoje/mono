import type { LocaleMonthNames } from './LocaleMonthNames'

/**
 * The short names of the twelve months of a locale.
 */
// The short names are plain strings: a type cannot say that any string has three letters, only that a literal has.
export type LocaleMonthShortNames = LocaleMonthNames<string>
