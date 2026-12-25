import type { CsvParser } from 'csv-parser'
import type { Options } from 'csv-parser'
import fs from 'fs-extra'
import { pipeline } from 'node:stream'

/**
 * Opens a CSV file as a stream of its rows.
 * @param filepath The path to the CSV file.
 */
export async function streamCsvFile(filepath: string, options: Options): Promise<CsvParser> {
  const parser = (await import('csv-parser')).default(options)
  // not pipe: it does not pass on an error of the read stream, which pipeline destroys the parser with
  return pipeline(fs.createReadStream(filepath), parser, ignore)
}

// the errors reach the caller through the parser
function ignore(): void {}
