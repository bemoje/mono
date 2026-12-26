import type { CruiseRequest } from './CruiseRequest'
import type { IModule } from 'dependency-cruiser'
import { Worker } from 'node:worker_threads'

// dependency-cruiser walks the syntax of a file by recursion, and one expression of a bundled package can be thousands
// of levels deep: the 4300 of pdf.js (unpdf) take up to 3 MB, and the main thread of node has 1 MB
const STACK_SIZE_MB = 64

/**
 * The modules that dependency-cruiser finds from the entries, with what each imports. It runs in a worker thread
 * (`cruiseWorker.ts`), as only a thread can be given a larger stack.
 *
 * @throws {Error} What dependency-cruiser throws, or if it cannot read TypeScript files (`loadDependencyCruiser`).
 */
export async function cruiseImports(request: CruiseRequest): Promise<IModule[]> {
  const worker = new Worker(new URL('./cruiseWorker.ts', import.meta.url), {
    execArgv: [],
    resourceLimits: { stackSizeMb: STACK_SIZE_MB },
    workerData: request,
  })
  return await new Promise((resolve, reject) => {
    worker.once('message', resolve)
    worker.once('error', reject)
    worker.once('exit', (code) => {
      reject(new Error(`The dependency-cruiser worker stopped with code ${code} and no result.`))
    })
  })
}
