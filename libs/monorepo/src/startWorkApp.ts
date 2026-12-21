import { openFileWin32 } from './internal/openFileWin32'
import { runTsFile } from './internal/runTsFile'
import { waitUntilListening } from './internal/waitUntilListening'
import { setTimeout as wait } from 'node:timers/promises'

const WORK_APP_PORT = 5917

/** Starts the site of the work app, and opens it in the browser once it listens. */
export async function startWorkApp(): Promise<void> {
  await Promise.all([
    runTsFile('apps/work/src/main.ts', `serve --port ${WORK_APP_PORT}`.split(' '), {
      stderr: 'inherit',
      stdout: 'inherit',
    }),
    waitUntilListening(WORK_APP_PORT).then(async () => {
      await wait(1000)
      return await openFileWin32(`http://127.0.0.1:${WORK_APP_PORT}/`)
    }),
  ])
}
