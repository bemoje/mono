import { TestExtnamePrefixes } from './TestExtnamePrefixes'
import { hasExtnamePrefix } from './hasExtnamePrefix'

/**
 * Whether the file is a test file: 'foo.test.ts' or 'foo.spec.ts' (`TestExtnamePrefixes`).
 */
export function isTestFile(filepath: string): boolean {
  return hasExtnamePrefix(filepath, [...TestExtnamePrefixes])
}
