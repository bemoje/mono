// Runs in a worker thread that node loads without tsx: only erasable
// TypeScript, and an import of a file has its extension.
import type { CruiseRequest } from './CruiseRequest'
import { cruiseModules } from './cruiseModules.ts'
import { parentPort } from 'node:worker_threads'
import { workerData } from 'node:worker_threads'

parentPort?.postMessage(await cruiseModules(workerData as CruiseRequest))
