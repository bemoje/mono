const READS = /^\s*\/\/\s*@reads\b(.*)$/

/**
 * The globs that a test declares it reads, from the `// @reads <glob> [<glob> ...]` lines at the top of its code: the
 * files of the repo it reads while it runs without importing them, as globs from the repo root (a leading `!`
 * excludes). There may be more than one such line, among the other line comments and blank lines before the first
 * line of code, as vitest takes `// @vitest-environment` for one file. A blank line after them keeps the import sorter
 * of the lint from taking them for the comment of the first import, which it moves.
 *
 * What one test reads is a dependency of that test, declared in the test as its imports are, and no structure of the
 * repo: it is not in repo.config.ts. The import graph cannot see such a read, so the task that runs the tests reruns a test when a file it declares
 * changes only through these lines. A test reads the repo in this way by a function that defaults to the repo of the
 * current working directory (`getWorkspaces()`), by a path built from the repo root or from `import.meta.dirname`, or
 * by a child process run on the repo: search a test for those when it is written. A test of this kind without the
 * line is not run again when a file it reads changes.
 *
 * @throws {Error} For an `@reads` line that names no glob, or one after the first line of code, where it would be
 * overlooked.
 */
export function parseReadsComments(code: string): string[] {
  const globs: string[] = []
  let isHeader = true
  for (const [index, line] of code.split(/\r?\n/).entries()) {
    const reads = READS.exec(line)
    if (reads) {
      if (!isHeader) {
        throw new Error(`line ${index + 1}: an @reads line comes before the first line of code, not after it`)
      }
      const named = reads[1].trim().split(/\s+/).filter(Boolean)
      if (named.length === 0) {
        throw new Error(`line ${index + 1}: an @reads line names the globs of the files the test reads`)
      }
      globs.push(...named)
    } else if (!/^\s*(\/\/.*)?$/.test(line)) {
      isHeader = false
    }
  }
  return globs
}
