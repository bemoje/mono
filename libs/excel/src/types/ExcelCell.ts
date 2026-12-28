/** What a cell of an `.xlsx` file holds, as it is written. An empty cell is `null`, and `undefined` when it is read. */
export type ExcelCell = string | number | boolean | Date | null
