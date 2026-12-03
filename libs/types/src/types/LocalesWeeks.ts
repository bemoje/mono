import type { LocaleWeekDayFullNames } from './LocaleWeekDayFullNames'
import type { LocaleWeekDayShortNames } from './LocaleWeekDayShortNames'

/**
 * The full and short week day names of a locale.
 */
export interface LocalesWeeks {
  weekdays: LocaleWeekDayFullNames
  weekdaysShort: LocaleWeekDayShortNames
}
