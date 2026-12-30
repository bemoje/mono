import { getFilesDependentOn } from '../../repo/graph/getFilesDependentOn'
import { isTestFile } from '../../repo/files/isTestFile'

/**
 * The tests to run for the given files, sorted: each of them that is a test, and every test that imports one of them,
 * directly or through other files.
 */
export function getTestsDependentOnFiles(
  files: readonly string[],
  /** What each file imports. */
  imports: ReadonlyMap<string, readonly string[]>
): string[] {
  return getFilesDependentOn(files, imports).filter(isTestFile)
}
