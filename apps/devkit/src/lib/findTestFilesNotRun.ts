import upath from 'upath'

/**
 * The files among `expected` that a report of vitest's json reporter does not list. A file is listed when vitest
 * collected it, whatever the result of its tests.
 *
 * @param expected - Test files from the root with forward slashes.
 * @param report - The text of the report.
 * @param root - The root of the repo, which the paths of the report are made relative to.
 * @throws {Error} When the report is not JSON or has no list of test files.
 */
export function findTestFilesNotRun(expected: readonly string[], report: string, root: string): string[] {
  const { testResults } = JSON.parse(report) as { testResults?: { name: string }[] }
  if (!Array.isArray(testResults)) {
    throw new TypeError('the report has no list of test files')
  }
  const ran = new Set(
    testResults.map(({ name }) => {
      return upath.relative(root, name)
    })
  )
  return expected.filter((file) => {
    return !ran.has(file)
  })
}
