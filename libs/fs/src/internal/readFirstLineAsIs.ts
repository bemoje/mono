import fs from 'fs-extra'
import readline from 'readline'

/** The first line of a file with the whitespace around it, but without a byte order mark. `''` for an empty file. */
export async function readFirstLineAsIs(filepath: string): Promise<string> {
  const stream = fs.createReadStream(filepath, 'utf8')
  try {
    for await (const line of readline.createInterface({ input: stream, crlfDelay: Infinity })) {
      return line.replace(/^\uFEFF/, '')
    }
    return ''
  } finally {
    // The rest of the file is not read, so the stream does not close the file
    // by itself
    stream.destroy()
  }
}
