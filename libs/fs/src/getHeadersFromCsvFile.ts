import { parseCsvHeaderLine } from '@bemoje/table/parseCsvHeaderLine'
import { readFirstLineAsIs } from './internal/readFirstLineAsIs'

/**
 * Extracts column headers from the first line of a CSV file.
 */
export async function getHeadersFromCsvFile(filepath: string, delimiter: string = ';'): Promise<string[]> {
  // As it is: with a tab as the delimiter, the whitespace around the line is of
  // its empty columns
  const firstLine = await readFirstLineAsIs(filepath)
  if (!firstLine.trim()) {
    throw new Error(`No first line found in file: ${filepath}`)
  }
  return parseCsvHeaderLine(firstLine, delimiter)
}
