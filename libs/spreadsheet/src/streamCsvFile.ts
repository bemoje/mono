import type { CsvParser } from 'csv-parser'
import type { CsvFileOptions } from './types/CsvFileOptions'
import fs from 'fs-extra'
import { pipeline } from 'node:stream'

const BYTE_ORDER_MARK = Buffer.from('\uFEFF')

/**
 * Opens a CSV file as a stream of its rows.
 * @param filepath The path to the CSV file.
 */
export async function streamCsvFile(filepath: string, options: CsvFileOptions): Promise<CsvParser> {
  const parser = (await import('csv-parser')).default(options)
  // not pipe: it does not pass on an error of the read stream, which pipeline destroys the parser with
  return pipeline(fs.createReadStream(filepath), skipByteOrderMark(parser), parser, ignore)
}

// csv-parser would keep the mark, as Excel writes it, in the first header or value
function skipByteOrderMark(parser: CsvParser) {
  return async function* (chunks: AsyncIterable<Buffer>): AsyncGenerator<Buffer> {
    // null once enough of the file is read to tell whether it starts with the mark
    let head: Buffer | null = Buffer.alloc(0)
    for await (const chunk of chunks) {
      if (!head) {
        yield chunk
        continue
      }
      head = Buffer.concat([head, chunk])
      if (head.length < BYTE_ORDER_MARK.length) {
        continue
      }
      if (head.subarray(0, BYTE_ORDER_MARK.length).equals(BYTE_ORDER_MARK)) {
        // csv-parser's count of the bytes, so that outputByteOffset stays the offset in the file
        Object.assign(parser, { bytesRead: BYTE_ORDER_MARK.length })
        head = head.subarray(BYTE_ORDER_MARK.length)
      }
      yield head
      head = null
    }
    // a file shorter than the mark
    if (head) {
      yield head
    }
  }
}

// the errors reach the caller through the parser
function ignore(): void {}
