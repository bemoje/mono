import { addMonths } from 'date-fns'
import { monthNameDa } from './monthNameDa'
import type * as example from '../examples/monthNameDaRelative.example'

/**
 * Get the (Danish) name of the month relative to the current month.
 *
 * @see {@link example}
 */
export function monthNameDaRelative(n: number): string {
  return monthNameDa(addMonths(new Date(), n).getMonth() + 1)
}
