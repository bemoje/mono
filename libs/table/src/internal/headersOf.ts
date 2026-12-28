import { tableEachToString } from '../tableEachToString'

/** The text of each cell of the first row, `[]` for a table with no rows. */
export function headersOf(table: readonly (readonly unknown[])[]): string[] {
  return tableEachToString(table.slice(0, 1))[0] ?? []
}
