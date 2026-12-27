import fs from 'fs-extra'
import { isNotFoundError } from './internal/isNotFoundError'
import { toError } from '@bemoje/object/toError'

/**
 * Synchronous version of `updateJsonFile`.
 */
export function updateJsonFileSync<T extends object = Record<string, unknown>, R extends object = T>(
  filepath: string,
  update: (parsedFileContent: T) => R,
  // The cast holds only when T allows an empty object: a caller with required keys passes its own default.
  defaultValue: T = {} as T
): R {
  // What the file holds, taken before the update runs: an update may change the object it is given in place.
  // Nothing when there is no file, and then the file is written whatever the update returns.
  let content = defaultValue
  let before: string | undefined
  try {
    content = fs.readJsonSync(filepath)
    before = JSON.stringify(content, null, 2)
  } catch (error) {
    if (!isNotFoundError(error)) {
      throw toError(error)
    }
  }
  const updated = update(content)
  const after = JSON.stringify(updated, null, 2)
  if (after !== before) {
    fs.outputFileSync(filepath, `${after}\n`)
  }
  return updated
}
