import { readFirstLineAsIs } from './internal/readFirstLineAsIs'

/**
 * Reads the first line of a file asynchronously, without the whitespace around it.
 */
export async function readFileFirstLine(filepath: string) {
  return (await readFirstLineAsIs(filepath)).trim()
}
