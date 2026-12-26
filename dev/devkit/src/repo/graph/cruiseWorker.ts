// Runs in a worker thread that node loads without tsx (`cruiseImports`): only erasable TypeScript, and an import of a
// file has its extension.
import type { CruiseRequest } from './CruiseRequest'
import extractTSConfig from 'dependency-cruiser/config-utl/extract-ts-config'
import { loadDependencyCruiser } from './loadDependencyCruiser.ts'
import { parentPort } from 'node:worker_threads'
import { workerData } from 'node:worker_threads'

const { entries, options, tsConfigPath } = workerData as CruiseRequest
const { cruise } = await loadDependencyCruiser()
const { output } = await cruise(
  entries,
  options,
  undefined,
  tsConfigPath ? { tsConfig: extractTSConfig(tsConfigPath) } : undefined
)
if (typeof output === 'string') {
  throw new TypeError('Expected dependency-cruiser to return its result as an object.')
}
parentPort?.postMessage(output.modules)
