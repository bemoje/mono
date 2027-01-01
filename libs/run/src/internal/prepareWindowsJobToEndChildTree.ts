import type { ChildProcess } from 'node:child_process'
import type { Options } from 'execa'
import { endChildTreeWhenThisProcessExits } from './endChildTreeWhenThisProcessExits'
import { getWindowsJobHelperOfThisProcess } from './getWindowsJobHelperOfThisProcess'

// Ready in under a second, on a busy machine in many: what msys starts before
// then is never ended. The wait ends once the helper is ready or gone, so only
// one that hangs takes this long
const WAIT_FOR_HELPER_AT_MOST_MS = 20_000

/**
 * How the tree of a child is ended on Windows, hidden, prepared before it starts: by a job object of the job helper,
 * which holds the tree whatever its parent ids say: msys starts a program by a process that exits, and a launcher may
 * exit too. The first run starts the helper, and waits for it only for a child that `orphansWhatItStarts`; any other
 * the helper takes when ready, with what it has started by then, by parent ids. When this process ends, what the job
 * holds ends too, whatever `endsWithThisProcess`: the child is in node's own job, which this one is then nested in.
 * Only a detached child is not, and its tree lives on.
 *
 * Not held: what a first child that is not msys starts by a process that exits before the helper is ready. While the
 * helper is not ready, and where it cannot run, the tree is ended when this process exits by taskkill, which finds it
 * by parent ids.
 */
export function prepareWindowsJobToEndChildTree(
  /** As the caller gave them: the child is started with them. */
  options: Options,
  {
    orphansWhatItStarts,
    endsWithThisProcess,
  }: {
    /** Whether the processes the child starts lose their parent at once. */
    orphansWhatItStarts: boolean
    /** Whether the tree ends when the helper does, or by taskkill while it is not ready. */
    endsWithThisProcess: boolean
  }
): {
  options: Options
  follow: (child: ChildProcess, pid: number) => { end: () => void; release: () => void; stopFollowing: () => void }
} {
  const helper = getWindowsJobHelperOfThisProcess()
  if (orphansWhatItStarts) {
    helper.waitWhileStarting(WAIT_FOR_HELPER_AT_MOST_MS)
  }
  const startedAtMs = Date.now()
  return {
    options,
    follow: (child, pid) => {
      helper.add(pid, startedAtMs, endsWithThisProcess)
      return {
        end: () => {
          return helper.end(pid)
        },
        release: () => {
          return helper.release(pid)
        },
        stopFollowing:
          helper.status() !== 'ready' && endsWithThisProcess
            ? endChildTreeWhenThisProcessExits(child, () => {
                return helper.status() === 'ready'
              })
            : () => {},
      }
    },
  }
}
