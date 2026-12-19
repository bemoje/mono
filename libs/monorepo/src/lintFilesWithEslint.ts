import type { EslintReport } from './types/EslintReport'
import { Worker } from 'node:worker_threads'
import { getRepoRootDirpath } from './getRepoRootDirpath'

/**
 * Lints the files with ESLint and its config in the repo root, without its cache, and writes the fixes: as `eslint
 * --fix <files>` does, with no limit to the length of the command line. ESLint runs in a worker thread without the
 * loader of this process (`internal/eslintWorker.ts`).
 *
 * @param files - Paths from the repo root; at least one, as ESLint lints every file for none.
 */
export async function lintFilesWithEslint(files: readonly string[]): Promise<EslintReport> {
  const worker = new Worker(new URL('./internal/eslintWorker.ts', import.meta.url), {
    execArgv: [],
    workerData: { cwd: getRepoRootDirpath(), files },
  })
  return await new Promise((resolve, reject) => {
    worker.once('message', resolve)
    worker.once('error', reject)
    worker.once('exit', (code) => {
      reject(new Error(`The ESLint worker stopped with code ${code} and no report.`))
    })
  })
}
