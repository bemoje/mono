import { hasExtnamePrefix } from './hasExtnamePrefix'
import repo from '../../../../../repo.config.ts'

/**
 * Whether the file is a test file, by the extname prefixes that the repo config declares for tests.
 */
export function isTestFile(filepath: string): boolean {
  return hasExtnamePrefix(filepath, repo.extnamePrefixes.tests)
}
