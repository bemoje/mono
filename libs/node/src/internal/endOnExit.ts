import type { ChildProcess } from 'node:child_process'
import cp from 'node:child_process'
import getTaskkillFile from './getTaskkillFile'

const running = new Set<ChildProcess>()

/**
 * Ends every tree that runs, and waits for it: a process that this one starts on Windows is in a job of node's that
 * ends it when this process ends, so a taskkill that is not waited for would end with this process, and the child of
 * each tree with it, before taskkill has found the rest of the tree by the child's id. One taskkill, hidden.
 */
const endAll = () => {
  const alive = [...running].filter((child) => child.exitCode === null && child.signalCode === null)
  if (alive.length) {
    const args = alive.flatMap((child) => ['/pid', String(child.pid)])
    cp.spawnSync(getTaskkillFile(), [...args, '/T', '/F'], { stdio: 'ignore', windowsHide: true })
  }
}

/**
 * Ends the tree of the child when this process ends, until the returned function is called: on Windows, where execa's
 * own cleanup would end only the child (and its taskkill is not hidden). One listener serves every child, so that
 * many at once do not warn.
 */
export default function endOnExit(child: ChildProcess): () => void {
  if (running.size === 0) {
    process.on('exit', endAll)
  }
  running.add(child)
  return () => {
    running.delete(child)
    if (running.size === 0) {
      process.off('exit', endAll)
    }
  }
}
