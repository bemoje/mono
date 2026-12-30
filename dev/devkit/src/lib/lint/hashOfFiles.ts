import { createHash } from 'node:crypto'

/**
 * A hash of the paths of the files and of their content: it changes when one of them is added, removed or edited.
 */
export function hashOfFiles(
  /** Sorted, each once. */
  files: readonly string[],
  /** The hash of the content of a file. */
  hashOf: (file: string) => string
): string {
  const hash = createHash('sha256')
  for (const file of files) {
    hash.update(`${file}\0${hashOf(file)}\n`)
  }
  return hash.digest('hex')
}
