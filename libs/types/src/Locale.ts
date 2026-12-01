export type LocaleMonthNames<T extends string> = [
  Jan: T,
  Feb: T,
  Mar: T,
  Apr: T,
  May: T,
  Jun: T,
  Jul: T,
  Aug: T,
  Sep: T,
  Oct: T,
  Nov: T,
  Dec: T,
]

export type LocaleWeekDayNames<T extends string> = [Sun: T, Mon: T, Tue: T, Wed: T, Thu: T, Fri: T, Sat: T]

// The short names are plain strings: a type cannot say that any string has three letters, only that a literal has.
export type LocaleMonthFullNames = LocaleMonthNames<string>
export type LocaleMonthShortNames = LocaleMonthNames<string>
export type LocaleWeekDayFullNames = LocaleWeekDayNames<string>
export type LocaleWeekDayShortNames = LocaleWeekDayNames<string>

export interface LocalesMonths {
  months: LocaleMonthFullNames
  monthsShort: LocaleMonthShortNames
}
export interface LocalesWeeks {
  weekdays: LocaleWeekDayFullNames
  weekdaysShort: LocaleWeekDayShortNames
}
