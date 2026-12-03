import type { ChildProcess } from 'node:child_process'
import cp from 'node:child_process'
import getTaskkillFile from './getTaskkillFile'

/**
 * Ends a child that runs on Windows, and every process it started, at once (`taskkill /T /F`): a console program has
 * nothing that asks it to end, so there is no grace. It must run while the child still runs, since taskkill finds the
 * tree by the parent ids. taskkill is started hidden: execa's own tree kill starts it without, which opens a window
 * when this process has no console. When taskkill cannot be started or fails, the child itself is ended.
 */
export default function endProcessTree(child: ChildProcess): void {
  if (child.pid === undefined || child.exitCode !== null || child.signalCode !== null) {
    return
  }
  cp.spawn(getTaskkillFile(), ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore', windowsHide: true })
    .on('error', () => child.kill())
    .on('exit', (code) => code && child.kill())
}
