import type { ChildProcess } from 'node:child_process'
import type { Options } from 'execa'
import crypto from 'node:crypto'
import endEveryProcessWhoseEnvironmentHoldsVariable from './endEveryProcessWhoseEnvironmentHoldsVariable'
import fs from 'node:fs'
import { onExit } from 'signal-exit'

const PREFIX_OF_MARK = 'BEMOJE_RUN_TREE_'

/**
 * How the tree of a child is ended where `/proc` is there (Linux), prepared before it starts (when is
 * `prepareToEndChildTree`'s); `undefined` where it is not. The child gets a mark of its own in its environment, which
 * what it starts inherits, also what leaves its process group. The marks of this process are kept with `extendEnv:
 * false` too, so that the tree of an outer run holds that of a run inside it.
 *
 * Ending the tree is SIGKILL of every process whose environment holds the mark: once the child is gone, which execa
 * asks first, and at once when this process exits (signal-exit) if `endsWithThisProcess`.
 *
 * @param options - As the caller gave them.
 * @param endsWithThisProcess - Whether the tree is ended when this process ends.
 * @param procFolder - Only for a test: the folder of `/proc`.
 */
export default function prepareMarkInEnvironmentToEndChildTree(
  options: Options,
  endsWithThisProcess: boolean,
  procFolder = '/proc'
):
  | {
      options: Options
      follow: (child: ChildProcess) => { end: () => void; release: () => void; stopFollowing: () => void }
    }
  | undefined {
  if (!fs.existsSync(procFolder)) {
    return undefined
  }
  const mark = PREFIX_OF_MARK + crypto.randomBytes(8).toString('hex')
  const marksOfThisProcess =
    options.extendEnv === false
      ? Object.fromEntries(Object.entries(process.env).filter(([name]) => name.startsWith(PREFIX_OF_MARK)))
      : {}
  const endTree = () => endEveryProcessWhoseEnvironmentHoldsVariable(mark, procFolder)
  return {
    options: { ...options, env: { ...marksOfThisProcess, ...options.env, [mark]: '1' } },
    follow: (child) => {
      return {
        end: () => {
          if (child.exitCode === null && child.signalCode === null) {
            child.once('exit', endTree)
          } else {
            endTree()
          }
        },
        release: () => {},
        stopFollowing: endsWithThisProcess ? onExit(endTree) : () => {},
      }
    },
  }
}
