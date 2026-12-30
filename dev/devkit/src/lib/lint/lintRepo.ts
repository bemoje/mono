import type { LintSummary } from './LintSummary'
import { chooseFilesToLint } from './chooseFilesToLint'
import { findLinksInPath } from '../../repo/files/findLinksInPath'
import { getLintGraph } from './getLintGraph'
import { getLintStamps } from './getLintStamps'
import { getLintStampsAfterRun } from './getLintStampsAfterRun'
import { getRepoRootDirpath } from '../../repo/workspaces/getRepoRootDirpath'
import { hashOfFile } from '../../repo/files/hashOfFile'
import { lintFilesWithEslint } from './lintFilesWithEslint'
import { memoize } from 'es-toolkit/function/memoize'
import { readLintCache } from './readLintCache'
import { writeLintCache } from './writeLintCache'

/**
 * Lints the files of the repo with ESLint, fixing what it can: those whose stamp changed since they last came out clean.
 * Then it stores the stamps of those that came out clean now. A file that is a link or behind one is not linted.
 */
export async function lintRepo(): Promise<LintSummary> {
  const cache = readLintCache()
  const hashOf = memoize(hashOfFile)
  const graph = await getLintGraph(hashOf, cache.imports)
  const root = getRepoRootDirpath()
  const { linked: skipped = [], own: files = [] } = Object.groupBy(
    chooseFilesToLint(getLintStamps(graph, hashOf), cache.stamps),
    (file) => {
      return findLinksInPath(root, file).length ? 'linked' : 'own'
    }
  )
  const report = files.length
    ? await lintFilesWithEslint(files)
    : { errors: '', warnings: '', errorCount: 0, clean: [], fixed: [] }
  const fixed = new Set(report.fixed)
  const after = getLintStamps(graph, (file) => {
    return fixed.has(file) ? hashOfFile(file) : hashOf(file)
  })
  const { imports, unknown, hashes } = graph
  writeLintCache({
    imports: { imports, unknown, hashes },
    stamps: getLintStampsAfterRun(after, cache.stamps, { ...report, linted: files }),
  })
  const { errors, warnings, errorCount } = report
  return { files: graph.files.length, linted: files.length, skipped, errors, warnings, errorCount }
}
