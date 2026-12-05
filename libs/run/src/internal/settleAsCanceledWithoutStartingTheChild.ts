import { ExecaError } from 'execa'
import type { Options } from 'execa'
import type { ResultPromise } from 'execa'
import cp from 'node:child_process'
import { execa } from 'execa'
import getFullPathOfWindowsTaskkill from './getFullPathOfWindowsTaskkill'
import platform from './platform'

/**
 * A subprocess for a `cancelSignal` that is aborted before the start: nothing is started, and it settles as execa
 * settles a run that was canceled (execa itself would start the child, then end it).
 *
 * The subprocess is execa's for a child that did not start, with the empty output its options give: a null byte in
 * `argv0` makes node refuse the spawn before anything starts. Should a node take it, the child is ended at once, with
 * its tree unless `killDescendants: false`.
 */
export default function settleAsCanceledWithoutStartingTheChild(
  file: string,
  fileArguments: readonly string[],
  options: Options
): ResultPromise {
  const reason: unknown = options.cancelSignal?.reason
  const neverStarted = execa(file, fileArguments, {
    ...options,
    argv0: '\0',
    cancelSignal: undefined,
    gracefulCancel: false,
    reject: false,
    verbose: 'none',
    // Off Windows a process group of its own, which is its tree; on Windows a hidden taskkill, not execa's
    killDescendants: !platform.isWindows() && options.killDescendants !== false,
  })
  if (neverStarted.pid !== undefined) {
    endAtOnceWithItsTree(neverStarted, options.killDescendants !== false)
  }
  const settled = neverStarted.then((notStarted) => {
    const { code: _, ...result } = notStarted as ExecaError
    const originalMessage = String((reason as Error | undefined)?.message ?? reason)
    const message = `Command was canceled: ${result.escapedCommand}\n${originalMessage}`
    const canceled = new (ExecaError as unknown as ErrorConstructor)(message, { cause: reason })
    const code = (reason as { code?: unknown } | undefined)?.code
    Object.assign(canceled, result, { shortMessage: message, originalMessage, isCanceled: true })
    Object.assign(canceled, typeof code === 'string' ? { code } : {})
    if (options.reject === false) {
      return canceled
    }
    throw canceled
  })
  return Object.assign(settled, neverStarted) as unknown as ResultPromise
}

/** Ends a child that started, and with `withTree` what it started; taskkill first, while the tree is whole. */
function endAtOnceWithItsTree(subprocess: ResultPromise, withTree: boolean): void {
  if (withTree && platform.isWindows()) {
    cp.spawnSync(getFullPathOfWindowsTaskkill(), ['/pid', String(subprocess.pid), '/T', '/F'], {
      stdio: 'ignore',
      windowsHide: true,
    })
  }
  subprocess.kill('SIGKILL')
}
