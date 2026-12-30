import fs from 'fs-extra'
import { isNotFoundError } from './internal/isNotFoundError'
import { toError } from '@bemoje/fn/toError'

/**
 * Updates a JSON file by applying a transformation function to the parsed content.
 * If the file doesn't exist, uses the default value. Any other failure to read it, such as content that is not JSON, is thrown and the file is left as it is.
 * Creates the file and directories if they don't exist.
 *
 * The file is written, indented by two spaces, only when the result differs from what the file holds.
 */
export async function updateJsonFile<T extends object = Record<string, unknown>, R extends object = T>(
  filepath: string,
  update: (parsedFileContent: T) => R | Promise<R>,
  // The cast holds only when T allows an empty object: a caller with required
  // keys passes its own default.
  defaultValue: T = {} as T
): Promise<R> {
  // What the file holds, taken before the update runs: an update may change the
  // object it is given in place. Nothing when there is no file, and then the
  // file is written whatever the update returns.
  let content = defaultValue
  let before: string | undefined
  try {
    content = await fs.readJson(filepath)
    before = JSON.stringify(content, null, 2)
  } catch (error) {
    if (!isNotFoundError(error)) {
      throw toError(error)
    }
  }
  const updated = await update(content)
  const after = JSON.stringify(updated, null, 2)
  if (after !== before) {
    await fs.outputFile(filepath, `${after}\n`)
  }
  return updated
}
