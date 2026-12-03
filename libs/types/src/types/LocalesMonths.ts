import type { LocaleMonthFullNames } from './LocaleMonthFullNames'
import type { LocaleMonthShortNames } from './LocaleMonthShortNames'

/**
 * The full and short month names of a locale.
 */
export interface LocalesMonths {
  months: LocaleMonthFullNames
  monthsShort: LocaleMonthShortNames
}
