import { openFileWin32 } from '@bemoje/monorepo/openFileWin32'
import { runTsFile } from '@bemoje/monorepo/runTsFile'
import { waitUntilListening } from '@bemoje/monorepo/waitUntilListening'
import { setTimeout as wait } from 'node:timers/promises'

const WORK_APP_PORT = 5917

/** `dk start-work-app`: starts the site of the work app, and opens it in the browser once it listens. */
export async function startWorkAppAction(): Promise<void> {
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
