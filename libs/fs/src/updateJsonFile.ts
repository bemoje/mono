import fs from 'fs-extra'

/**
 * Updates a JSON file by applying a transformation function to the parsed content.
 * If the file doesn't exist or can't be parsed, uses the default value.
 * Creates the file and directories if they don't exist.
 *
 * The file is written, indented by two spaces, only when the result differs from what the file holds.
 */
export async function updateJsonFile<T extends object, R extends object>(
  filepath: string,
  update: (parsedFileContent: T) => R | Promise<R>,
  defaultValue: T = {} as T
): Promise<R> {
  // What the file holds, taken before the update runs: an update may change the object it is given in place.
  // Nothing when there is no file that can be read, and then the file is written whatever the update returns.
  let content = defaultValue
  let before: string | undefined
  try {
    content = await fs.readJson(filepath)
    before = JSON.stringify(content, null, 2)
  } catch (_) {
    //
  }
  const updated = await update(content)
  const after = JSON.stringify(updated, null, 2)
  if (after !== before) {
    await fs.outputFile(filepath, `${after}\n`)
  }
  return updated
}
