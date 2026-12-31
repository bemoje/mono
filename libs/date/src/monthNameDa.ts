/**
 * Returns the name, in Danish language, of the month corresponding to the provided month number.
 *
 * @throws if the provided month number is not a valid month.
 */
export function monthNameDa(/** From 1, January, to 12. */ month: number): string {
  if (month < 1 || month > 12) {
    throw new Error(`Invalid month number. Got: ${month}`)
  }
  return MONTH_NAMES_DA[month]
}

const MONTH_NAMES_DA = [
  '',
  'Januar',
  'Februar',
  'Marts',
  'April',
  'Maj',
  'Juni',
  'Juli',
  'August',
  'September',
  'Oktober',
  'November',
  'December',
] as const
