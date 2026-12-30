import { getFilesDependentOn } from '../../repo/graph/getFilesDependentOn'
import { isTestFile } from '../../repo/files/isTestFile'

/**
 * The tests to run for the given files, sorted: each of them that is a test, and every test that imports one of them,
 * directly or through other files.
 *
 * @param imports - What `getImportDependencyGraph` gives.
 */
export function getTestsDependentOnFiles(
  files: readonly string[],
  imports: ReadonlyMap<string, readonly string[]>
): string[] {
  return getFilesDependentOn(files, imports).filter(isTestFile)
}
