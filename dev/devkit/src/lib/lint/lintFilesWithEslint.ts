import type { EslintReport } from './EslintReport'
import { runLintWorker } from './runLintWorker'

/**
 * Lints the files with ESLint and its config in the repo root, without its cache, and writes the fixes: as `eslint
 * --fix <files>` does, with no limit to the length of the command line. ESLint runs in a worker thread without the
 * loader of this process (`eslintWorker.ts`).
 *
 * @param files - Paths from the repo root; at least one, as ESLint lints every file for none.
 */
export async function lintFilesWithEslint(files: readonly string[]): Promise<EslintReport> {
  return await runLintWorker(new URL('./eslintWorker.ts', import.meta.url), files)
}
