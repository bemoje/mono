import type { ContentSearchThread } from './ThreadedContentSearch'
import { Worker } from 'node:worker_threads'

/**
 * Starts the thread that searches the contents of files: the script of this process again, as `runSelf` starts it,
 * which serves the search when it is not the main thread (main.ts). So it is there in the one file of a build too.
 * An error in the thread is one of this process.
 */
export function startContentSearchThread(): ContentSearchThread {
  const worker = new Worker(process.argv[1])
  worker.on('error', (error) => {
    throw error
  })
  return worker
}
