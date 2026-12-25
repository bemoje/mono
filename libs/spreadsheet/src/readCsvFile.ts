import type { Options } from 'csv-parser'
import { streamCsvFile } from './streamCsvFile'

/**
 * Reads a CSV file and parses it into an array of objects.
 * @param filepath The path to the CSV file.
 */
export async function readCsvFile(filepath: string, options: Options): Promise<Record<string, string>[]> {
  const stream = await streamCsvFile(filepath, options)
  return await stream.toArray()
}
