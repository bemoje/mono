import type { ContentSearchThread } from './ThreadedContentSearch'
import { Worker } from 'node:worker_threads'
import fs from 'node:fs'
import { toError } from '@bemoje/object/toError'

/**
 * Starts the thread that searches the contents of files: the script of this process again, as `runSelf` starts it,
 * which serves the search when it is not the main thread (main.ts). So it is there in the one file of a build too.
 * The script is started by its real path: where bfind is installed, it is run through a link without an extension.
 * An error in the thread is one of this process.
 */
export function startContentSearchThread(): ContentSearchThread {
  const worker = new Worker(fs.realpathSync(process.argv[1]))
  worker.on('error', (error) => {
    throw toError(error)
  })
  return worker
}
