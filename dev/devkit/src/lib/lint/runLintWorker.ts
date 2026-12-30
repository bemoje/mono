import { Worker } from 'node:worker_threads'
import { getRepoRootDirpath } from '../../repo/workspaces/getRepoRootDirpath'

/**
 * Runs ESLint over the files in a worker thread, from the repo root, and gives what the worker reports. The worker
 * runs without the loader of this process, which loads some modules of a plugin twice, so that its rules fail.
 *
 * @param files - Paths from the repo root; at least one, as ESLint lints every file for none.
 */
export async function runLintWorker<Report>(worker: URL, files: readonly string[]): Promise<Report> {
  const thread = new Worker(worker, { execArgv: [], workerData: { cwd: getRepoRootDirpath(), files } })
  return await new Promise((resolve, reject) => {
    thread.once('message', resolve)
    thread.once('error', reject)
    thread.once('exit', (code) => {
      reject(new Error(`The ESLint worker stopped with code ${code} and no report.`))
    })
  })
}
