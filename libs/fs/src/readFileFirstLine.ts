import { readFirstLineAsIs } from './internal/readFirstLineAsIs'
import type * as example from '../examples/readFileFirstLine.example'

/**
 * Reads the first line of a file asynchronously, without the whitespace around it.
 *
 * @see {@link example}
 */
export async function readFileFirstLine(filepath: string): Promise<string> {
  return (await readFirstLineAsIs(filepath)).trim()
}
