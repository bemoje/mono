import { createHash } from 'node:crypto'

/**
 * A hash of the paths of the files and of their content: it changes when one of them is added, removed or edited.
 *
 * @param files - Sorted, each once.
 * @param hashOf - The hash of the content of a file (`hashOfFile`).
 */
export function hashOfFiles(files: readonly string[], hashOf: (file: string) => string): string {
  const hash = createHash('sha256')
  for (const file of files) {
    hash.update(`${file}\0${hashOf(file)}\n`)
  }
  return hash.digest('hex')
}
