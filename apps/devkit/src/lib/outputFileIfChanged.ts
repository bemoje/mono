import fs from 'fs-extra'

/**
 * Writes content to a file only if the file doesn't exist or if the content has changed.
 *
 * @param options.isFix - When false, it writes nothing.
 * @returns The file, when it is (or with `isFix` false, would be) written.
 */
export async function outputFileIfChanged(
  filepath: string,
  content: string,
  { isFix }: { readonly isFix: boolean }
): Promise<string | undefined> {
  if (await fs.pathExists(filepath)) {
    const cur = await fs.readFile(filepath, 'utf8')
    if (cur === content) {
      return
    }
  }
  if (isFix) {
    await fs.outputFile(filepath, content)
  }
  return filepath
}
