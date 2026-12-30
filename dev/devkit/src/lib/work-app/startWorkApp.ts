import repo from '../../../../../repo.config.ts'
import { getRepoRootDirpath } from '../../repo/workspaces/getRepoRootDirpath'
import { openFileWin32 } from '../openFileWin32'
import { resolveWritable } from '../../repo/files/resolveWritable'
import { runTsFile } from './runTsFile'
import { waitUntilListening } from './waitUntilListening'
import { setTimeout as wait } from 'node:timers/promises'

const WORK_APP_PORT = 5917
// Vite empties and writes it
const VITE_CACHE = `${repo.kinds.dev}/work/${repo.paths.nodeModules}/.vite`

/** Starts the site of the work app, and opens it in the browser once it listens. */
export async function startWorkApp(): Promise<void> {
  resolveWritable(getRepoRootDirpath(), VITE_CACHE)
  await Promise.all([
    runTsFile('dev/work/src/main.ts', `serve --port ${WORK_APP_PORT}`.split(' '), {
      stderr: 'inherit',
      stdout: 'inherit',
    }),
    waitUntilListening(WORK_APP_PORT).then(async () => {
      await wait(1000)
      return await openFileWin32(`http://127.0.0.1:${WORK_APP_PORT}/`)
    }),
  ])
}
