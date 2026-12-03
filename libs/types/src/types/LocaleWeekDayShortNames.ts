import type { LocaleWeekDayNames } from './LocaleWeekDayNames'

/**
 * The short names of the seven week days of a locale.
 */
// The short names are plain strings: a type cannot say that any string has three letters, only that a literal has.
export type LocaleWeekDayShortNames = LocaleWeekDayNames<string>
