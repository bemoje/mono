import { SemanticExtnamePrefix } from './SemanticExtnamePrefix'
import { hasExtnamePrefix } from './hasExtnamePrefix'

/**
 * Whether the file is a test file, e.g. 'foo.test.ts'.
 */
export function isTestFile(filepath: string): boolean {
  return hasExtnamePrefix(filepath, SemanticExtnamePrefix.test)
}
