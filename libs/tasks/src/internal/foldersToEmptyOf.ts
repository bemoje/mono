import type { Task } from '../types/Task'
import pathFromRoot from './pathFromRoot'
import upath from 'upath'

/**
 * The folders that the tasks named for a run empty before it (`emptyBeforeRun`), from the root, each once; and a
 * refusal for each that is not inside the root (the root itself included).
 */
export default function foldersToEmptyOf(
  named: readonly Task[],
  root: string
): { foldersToEmpty: string[]; refusals: string[] } {
  const foldersToEmpty: string[] = []
  const refusals: string[] = []
  for (const task of named) {
    for (const folder of task.emptyBeforeRun) {
      const fromRoot = pathFromRoot(folder, root)
      if (fromRoot === '' || upath.isAbsolute(fromRoot)) {
        refusals.push(`${task.name}: emptyBeforeRun names ${folder}, which is not inside the root`)
      } else if (!foldersToEmpty.includes(fromRoot)) {
        foldersToEmpty.push(fromRoot)
      }
    }
  }
  return { foldersToEmpty, refusals }
}
