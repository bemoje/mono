import { defaultIgnore } from '../files/defaultIgnore'
import { escape } from 'minimatch'
import pathFromRoot from './pathFromRoot'

/**
 * The ignore list of a run: the one it is given (or the default), and its own record file with the file it is written
 * to before it is renamed. The record is never among a task's files: it changes after every pass.
 */
export default function ignoreOfRun(
  ignore: readonly string[] | undefined,
  recordFile: string,
  root: string
): string[] {
  return [
    ...(ignore ?? defaultIgnore),
    `${escape(pathFromRoot(recordFile, root), { windowsPathsNoEscape: true })}*`,
  ]
}
