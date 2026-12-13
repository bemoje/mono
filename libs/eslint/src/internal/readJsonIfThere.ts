import fs from 'node:fs'
import { isNotFoundError } from './isNotFoundError'

/**
 * The JSON of a file, or undefined when the file is not there. Throws a SyntaxError when it is not JSON.
 *
 * @param read - How the file is read: by default as UTF-8 from disk.
 */
export function readJsonIfThere(file: string, read: (file: string) => string = readText): unknown {
  let text: string
  try {
    text = read(file)
  } catch (error) {
    if (isNotFoundError(error)) {
      return undefined
    }
    throw error
  }
  return JSON.parse(text)
}

function readText(file: string): string {
  return fs.readFileSync(file, 'utf8')
}
