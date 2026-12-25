import { hasExtnamePrefix } from './hasExtnamePrefix'
import repo from '../../../../../repo.config.ts'

/**
 * Whether the file is a test file: 'foo.test.ts' or 'foo.spec.ts' (`extnamePrefixes.tests` of repo.config.ts).
 */
export function isTestFile(filepath: string): boolean {
  return hasExtnamePrefix(filepath, repo.extnamePrefixes.tests)
}
