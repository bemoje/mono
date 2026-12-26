import type { CsvFileOptions } from './types/CsvFileOptions'
import { streamCsvFile } from './streamCsvFile'

/**
 * Reads a CSV file and parses it into an array of objects.
 * @template Row What the options make of a row. The rows are not checked against it.
 * @param filepath The path to the CSV file.
 */
export async function readCsvFile<Row = Record<string, string>>(
  filepath: string,
  options: CsvFileOptions
): Promise<Row[]> {
  const stream = await streamCsvFile(filepath, options)
  // no cast: node types the rows as any, so Row is the caller's word for them
  return await stream.toArray()
}
