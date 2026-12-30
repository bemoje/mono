import fs from 'fs-extra'

/**
 * Hands the content of a file to a function and writes back what it returns, synchronously. A missing file is created.
 */
export function updateFileSync(filepath: string, update: (fileContent: string) => string): void {
  fs.ensureFileSync(filepath)
  const content = fs.readFileSync(filepath, 'utf8')
  const updated = update(content)
  fs.outputFileSync(filepath, updated)
}
