import fs from 'node:fs'
import { toError } from '@bemoje/fn/toError'

/** What the JSON of a file says, with or without a byte order mark. An error names the file. */
export function readJsonFile(filepath: string): unknown {
  try {
    return JSON.parse(fs.readFileSync(filepath, 'utf8').replace(/^\uFEFF/, '')) as unknown
  } catch (error) {
    const failure = toError(error)
    failure.message = `${filepath}: ${failure.message}`
    throw failure
  }
}
