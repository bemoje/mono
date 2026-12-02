import type { ImportGraph } from '../files/ImportGraph'
import type { Task } from '../task/Task'
import type { TaskDecision } from './TaskDecision'
import type { TaskFilesNow } from '../files/TaskFileHashes'
import type { TaskRecordEntry } from '../record/TaskRecord'
import fs from 'fs-extra'
import hashOf from '../internal/hashOf'
import importersOf from '../internal/importersOf'
import { isSelected } from '../files/isSelected'
import reachable from '../internal/reachable'
import upath from 'upath'

/** What {@link decideTask} takes. */
export type DecideTaskInput = {
  readonly task: Task
  /** Its entry in the record; undefined when it has none. */
  readonly entry: TaskRecordEntry | undefined
  /** The hashes of its files as they are now: at its turn, never earlier. */
  readonly files: TaskFilesNow
  /** The globs of the run; empty when it is not narrowed. */
  readonly selection: readonly string[]
  readonly root: string
  /** The run ignores the record. */
  readonly isForced: boolean
  /** It is a teardown of a task in the run: never skipped. */
  readonly isTeardown?: boolean
  /** What the files of the repo import. Without it, a `'related'` task is decided as a `'whole'` one. */
  readonly importGraph?: ImportGraph
  /**
   * Whether a file is there. Asked of a recorded file that a `'related'` task no longer reads: one that is there just
   * leaves the entry, one that is gone means everything. Default: it is looked for on disk.
   */
  readonly isOnDisk?: (file: string) => boolean
}

/**
 * What one task has to do now. In this order:
 *
 * 1. No `run`: a group, nothing to do. A teardown runs, everything: it is never skipped.
 * 2. No `inputFiles` declared: it runs, everything.
 * 3. The run is forced, or 4. it has no record entry: everything.
 * 5. A config file is changed, new or gone against the entry: everything.
 * 6. A recorded output file that is not also an input is changed or gone: everything.
 * 7. Otherwise, of the input files within the selection, the changed (new, or another hash) and the removed (in the
 *    entry, gone): none, it is skipped. `'whole'`: everything. `'file'`: the changed files only; with only removed
 *    files it has nothing to run.
 *
 * A `'related'` task given an import graph reads its input files and every file they import, directly or through
 * others. Its changed and removed files are looked for in all it reads, and it works on the input files within the
 * selection that a changed file affects: the changed files and every file that imports one, directly or through
 * others. A recorded file that is gone from disk means everything; one that is there but no longer read just leaves
 * the entry (the file that dropped the import changed, and the work is found from there). Without a graph it is
 * decided as `'whole'`.
 *
 * Everything is the input files within the selection for a task that can be narrowed (skipped when there are none),
 * and all of them for a `'whole'` task, which cannot be.
 */
export function decideTask(input: DecideTaskInput): TaskDecision {
  const { task, entry, files, selection, root, importGraph } = input
  if (!task.run) {
    return { kind: 'group', reason: 'a group: it passes when what it depends on passed' }
  }
  const inputs = Object.keys(files.inputFileHashes).sort()
  const readNow = { ...files.importedFileHashes, ...files.inputFileHashes }
  const reads = Object.keys(readNow).sort()
  const selected = (file: string) => isSelected(file, selection, root)
  const isRelated = task.granularity === 'related' && importGraph !== undefined
  const isWhole = task.granularity === 'whole' || (task.granularity === 'related' && !isRelated)
  // Where changes and removals are looked for: in all it reads for a related task, else within the selection
  const isCounted = isRelated ? () => true : selected
  const changedOf = (isIn: (file: string) => boolean) =>
    reads.filter((file) => isIn(file) && hashOf(readNow, file) !== hashOf(entry?.inputFileHashes ?? {}, file))
  // A recorded file that a related task no longer reads, but that is still there, just leaves its entry
  const isOnDisk = input.isOnDisk ?? ((file: string) => fs.existsSync(upath.resolve(root, file)))
  const isGone = (file: string) => hashOf(readNow, file) === undefined && !(isRelated && isOnDisk(file))
  const removedOf = (isIn: (file: string) => boolean) =>
    Object.keys(entry?.inputFileHashes ?? {})
      .filter((file) => isIn(file) && isGone(file))
      .sort()

  if (input.isTeardown) {
    return run('a teardown: never skipped', 'everything', inputs, true, changedOf(isCounted), [])
  }
  if (task.inputFiles === undefined) {
    return run('it declares no input files', 'everything', [], true, [], [])
  }
  const everything = (reason: string): TaskDecision => {
    const work = isWhole ? inputs : inputs.filter(selected)
    if (work.length === 0 && selection.length > 0) {
      return { kind: 'skip', reason: 'none of its input files is in the selection', removedFiles: [] }
    }
    const removed = removedOf(isWhole || isRelated ? () => true : selected)
    return run(reason, 'everything', work, work.length === inputs.length, changedOf(isCounted), removed)
  }

  if (input.isForced) {
    return everything('forced')
  }
  if (!entry) {
    return everything('no pass recorded')
  }
  const configOrOutputChange = configOrOutputChangeOf(entry, files, readNow)
  if (configOrOutputChange !== undefined) {
    return everything(configOrOutputChange)
  }

  const changed = changedOf(isCounted)
  const removed = removedOf(isCounted)
  if (changed.length === 0 && removed.length === 0) {
    return { kind: 'skip', reason: 'nothing it reads changed', removedFiles: [] }
  }
  const areGone = () => `${andMore(removed)} ${removed.length > 1 ? 'are' : 'is'} gone`
  if (isWhole) {
    return everything(changed.length > 0 ? `${andMore(changed)} changed` : areGone())
  }
  if (isRelated) {
    return removed.length > 0
      ? everything(areGone())
      : affectedRun(changed, inputs, importGraph!, selected, selection.length > 0)
  }
  if (changed.length === 0) {
    return { kind: 'skip', reason: `nothing to run: ${count(removed)} removed`, removedFiles: removed }
  }
  const reason = `${count(changed)} changed${removed.length > 0 ? `, ${removed.length} removed` : ''}`
  return run(reason, 'changed', changed, changed.length === inputs.length, changed, removed)
}

/** Rules 5 and 6: why a config file or a recorded output file means everything; undefined when none does. */
function configOrOutputChangeOf(
  entry: TaskRecordEntry,
  files: TaskFilesNow,
  readNow: Record<string, string>
): string | undefined {
  const configFiles = [
    ...new Set([...Object.keys(entry.configFileHashes), ...Object.keys(files.configFileHashes)]),
  ]
  for (const file of configFiles.sort()) {
    const was = hashOf(entry.configFileHashes, file)
    const now = hashOf(files.configFileHashes, file)
    if (was !== now) {
      return `config file ${file} ${was === undefined ? 'is new' : now === undefined ? 'is gone' : 'changed'}`
    }
  }
  const isRead = (file: string) =>
    hashOf(readNow, file) !== undefined || hashOf(entry.inputFileHashes, file) !== undefined
  for (const file of Object.keys(entry.outputFileHashes).sort()) {
    const now = hashOf(files.outputFileHashes, file)
    if (!isRead(file) && now !== hashOf(entry.outputFileHashes, file)) {
      return `output file ${file} ${now === undefined ? 'is gone' : 'changed'}`
    }
  }
  return undefined
}

/** A `'related'` task with an import graph: it works on the input files within the selection that a change affects. */
function affectedRun(
  changed: readonly string[],
  inputs: readonly string[],
  importGraph: ImportGraph,
  selected: (file: string) => boolean,
  hasSelection: boolean
): TaskDecision {
  const affected = reachable(changed, importersOf(importGraph))
  const work = inputs.filter((file) => affected.has(file) && selected(file))
  if (work.length === 0) {
    const reason = hasSelection
      ? 'none of the affected files is in the selection'
      : 'the changed files affect none of its input files'
    return { kind: 'skip', reason, removedFiles: [] }
  }
  const reason = `${count(work)} affected by ${count(changed, 'changed ')}`
  return run(reason, 'changed', work, work.length === inputs.length, changed, [])
}

function run(
  reason: string,
  scope: 'everything' | 'changed',
  files: readonly string[],
  isEverything: boolean,
  changedFiles: readonly string[],
  removedFiles: readonly string[]
): TaskDecision {
  return { kind: 'run', reason, scope, files, isEverything, changedFiles, removedFiles }
}

/** `3 files`, `1 file`, `3 changed files`. */
function count(files: readonly string[], adjective = ''): string {
  return `${files.length} ${adjective}file${files.length === 1 ? '' : 's'}`
}

/** The first file, and how many more: `src/a.ts and 2 more`. */
function andMore(files: readonly string[]): string {
  return files.length > 1 ? `${files[0]} and ${files.length - 1} more` : files[0]
}
