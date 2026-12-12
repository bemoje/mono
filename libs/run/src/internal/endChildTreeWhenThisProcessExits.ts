import type { ChildProcess } from 'node:child_process'
import cp from 'node:child_process'
import getFullPathOfWindowsTaskkill from './getFullPathOfWindowsTaskkill'
import { onExit } from 'signal-exit'

/** Each child, with whether its tree is ended otherwise by then */
const childrenWhoseTreeEndsOnExit = new Map<ChildProcess, () => boolean>()
let stopListening: () => void

/**
 * Ends every tree that runs, and waits for it: a process that this one starts on Windows is in a job of node's that
 * ends it when this process ends, so a taskkill that is not waited for would end with this process, and the child of
 * each tree with it, before taskkill has found the rest of the tree by the child's id. One taskkill, hidden.
 */
const endEveryChildTreeThatStillRuns = () => {
  const running = [...childrenWhoseTreeEndsOnExit]
    .filter(([child, isEndedOtherwise]) => {
      return child.exitCode === null && child.signalCode === null && !isEndedOtherwise()
    })
    .map(([child]) => {
      return child
    })
  if (running.length) {
    const pidArguments = running.flatMap((child) => {
      return ['/pid', String(child.pid)]
    })
    cp.spawnSync(getFullPathOfWindowsTaskkill(), [...pidArguments, '/T', '/F'], {
      stdio: 'ignore',
      windowsHide: true,
    })
  }
}

/**
 * Ends the tree of the child when this process ends, also on Ctrl+C (by signal-exit, as execa's own cleanup), until
 * the returned function is called, unless `isEndedOtherwise` says so then: on Windows, where execa's cleanup starts
 * its taskkill without waiting for it, and not hidden. One listener serves every child, so that many at once do not
 * warn.
 */
export default function endChildTreeWhenThisProcessExits(
  child: ChildProcess,
  isEndedOtherwise: () => boolean
): () => void {
  if (childrenWhoseTreeEndsOnExit.size === 0) {
    stopListening = onExit(endEveryChildTreeThatStillRuns)
  }
  childrenWhoseTreeEndsOnExit.set(child, isEndedOtherwise)
  return () => {
    childrenWhoseTreeEndsOnExit.delete(child)
    if (childrenWhoseTreeEndsOnExit.size === 0) {
      stopListening()
    }
  }
}
