import type { HashCache } from '../files/hashTaskFiles'
import type { ImportGraph } from '../files/ImportGraph'
import type { Plan } from './Plan'
import type { PlanEdge } from './Plan'
import type { Task } from '../task/Task'
import type { TaskFilesNow } from '../files/TaskFileHashes'
import { decideTask } from '../decide/decideTask'
import { defaultRecordFile } from '../record/defaultRecordFile'
import { findCycle } from '@bemoje/queue/findCycle'
import foldersToEmptyOf from '../internal/foldersToEmptyOf'
import fs from 'fs-extra'
import { hashTaskFiles } from '../files/hashTaskFiles'
import matchesGlobs from '../internal/matchesGlobs'
import pathFromRoot from '../internal/pathFromRoot'
import reachable from '../internal/reachable'
import { readTaskRecord } from '../record/readTaskRecord'
import resolveGlobs from '../internal/resolveGlobs'
import { topologicalOrder } from '@bemoje/queue/topologicalOrder'
import upath from 'upath'

/** What {@link planRun} takes. */
export type PlanRunOptions = {
  /** The root of the run: the globs are from it. */
  readonly root: string
  /** The tasks named for the run. Every task they reach through `dependsOn` and `teardown` is in it too. */
  readonly tasks: readonly Task[]
  /** Globs from the root that the run is narrowed to. Default: none, everything. */
  readonly selection?: readonly string[]
  /** Ignore the record. Default: false. */
  readonly isForced?: boolean
  /** Left out of every task's files. Default: `defaultIgnore`. */
  readonly ignore?: readonly string[]
  /** From the root, or absolute. Default: {@link defaultRecordFile}. */
  readonly recordFile?: string
  /** What the files of the repo import. Without it, a `'related'` task is decided as a `'whole'` one. */
  readonly importGraph?: ImportGraph
  /** Hashes kept between calls, by absolute path. Default: a cache of this plan alone. */
  readonly hashCache?: HashCache
}

/** The tasks of a run by name, with the files of each as they are now. */
type TasksOfRun = {
  readonly root: string
  readonly taskOf: (name: string) => Task
  readonly filesOf: ReadonlyMap<string, Required<TaskFilesNow>>
}

/**
 * Works out a run before it starts, from the files as they are now: the tasks in it, their order, why the run would be
 * refused, and what each task would do.
 *
 * @remarks
 * The order: a task comes after what it depends on; a teardown after the task that names it and everything in the run
 * that depends on that task; and a task that writes a file another reads (its input or config files, and for a
 * `'related'` task what its input files import) before that one, found with the files on disk, both ways. Where what
 * the tasks declare (`dependsOn`, `teardown`, directly or through others) orders two tasks, in either direction,
 * nothing is added. Where nothing orders tasks, the order they are named and reached in stands.
 *
 * Refused: two tasks of one name; two tasks that each write what the other reads, with no declared order; a cycle;
 * and a folder of `emptyBeforeRun` that is not inside the root.
 *
 * The folders that the named tasks empty before the run are taken as emptied: their files are gone, and so is the
 * record when it is in one. Nothing is removed here.
 */
export async function planRun(options: PlanRunOptions): Promise<Plan> {
  const root = upath.resolve(options.root)
  const { importGraph } = options
  const selection = options.selection ?? []
  const isForced = options.isForced ?? false
  const planOf = (refusals: string[], foldersToEmpty: string[], tasks: Plan['tasks'] = []): Plan => ({
    root,
    selection,
    isForced,
    hasImportGraph: importGraph !== undefined,
    foldersToEmpty,
    refusals,
    tasks,
  })

  const reached = reach(options.tasks)
  const nameRefusals = nameRefusalsOf(reached)
  if (nameRefusals.length > 0) {
    return planOf(nameRefusals, [])
  }
  const byName = new Map(reached.map((task) => [task.name, task]))
  const names = reached.map(({ name }) => name)
  const { foldersToEmpty, refusals } = foldersToEmptyOf(options.tasks, root)
  const isEmptied = (file: string) =>
    foldersToEmpty.some((folder) => file === folder || file.startsWith(`${folder}/`))

  // The files of every task as they are now, as if the folders to empty were emptied
  const hashCache = options.hashCache ?? new Map<string, Promise<string | undefined>>()
  const filesOf = new Map<string, Required<TaskFilesNow>>()
  const kept = (hashes: Record<string, string>) =>
    Object.fromEntries(Object.entries(hashes).filter(([file]) => !isEmptied(file)))
  for (const task of reached) {
    const files = await hashTaskFiles(task, {
      root,
      hashCache,
      ...(options.ignore ? { ignore: options.ignore } : {}),
      ...(importGraph ? { importGraph } : {}),
    })
    filesOf.set(task.name, {
      inputFileHashes: kept(files.inputFileHashes),
      configFileHashes: kept(files.configFileHashes),
      outputFileHashes: kept(files.outputFileHashes),
      importedFileHashes: kept(files.importedFileHashes),
    })
  }
  const run: TasksOfRun = { root, taskOf: (name) => byName.get(name)!, filesOf }

  // What the tasks declare decides which writers and readers are ordered; a teardown then comes after all that comes
  // after the task that names it, through any edge
  const declared = declaredEdgesOf(reached)
  const written = writerEdgesOf(names, declared.edges, run)
  const dependsOnEdges = declared.edges.filter(({ kind }) => kind === 'dependsOn')
  const teardownEdges = teardownEdgesOf(names, declared.teardowns, [...dependsOnEdges, ...written.edges])
  const edges = [...dependsOnEdges, ...teardownEdges, ...written.edges]
  const { teardownOf } = declared
  refusals.push(...written.refusals)
  const waitsOn = (name: string) => edges.filter(({ after }) => after === name).map(({ before }) => before)
  const cycle = findCycle(names, waitsOn)
  if (cycle) {
    refusals.push(cycleRefusalOf(cycle, edges))
  }
  if (refusals.length > 0) {
    return planOf(refusals, foldersToEmpty)
  }

  const recordFile = pathFromRoot(options.recordFile ?? defaultRecordFile, root)
  const record = isEmptied(recordFile) ? { passed: {} } : readTaskRecord(upath.resolve(root, recordFile))
  const ordered = topologicalOrder(names, waitsOn)
  const position = new Map(ordered.map((name, index) => [name, index]))
  const named = new Set(options.tasks)
  return planOf(
    [],
    foldersToEmpty,
    ordered.map((name) => {
      const task = run.taskOf(name)
      return {
        task,
        isNamed: named.has(task),
        teardownOf: teardownOf.get(name)!,
        runsAfter: edges
          .filter(({ after }) => after === name)
          .sort((a, b) => position.get(a.before)! - position.get(b.before)!),
        decision: decideTask({
          task,
          entry: Object.hasOwn(record.passed, name) ? record.passed[name] : undefined,
          files: filesOf.get(name)!,
          selection,
          root,
          isForced,
          isTeardown: teardownOf.get(name)!.length > 0,
          ...(importGraph ? { importGraph } : {}),
          isOnDisk: (file) => !isEmptied(file) && fs.existsSync(upath.resolve(root, file)),
        }),
      }
    })
  )
}

/** The tasks named, then every task they reach through `dependsOn` and `teardown`, each once, as they are reached. */
function reach(named: readonly Task[]): Task[] {
  const reached: Task[] = []
  for (let index = 0, next: Task[] = [...named]; index < next.length; index++) {
    const task = next[index]
    if (!reached.includes(task)) {
      reached.push(task)
      next = [...next, ...task.dependsOn, ...task.teardown]
    }
  }
  return reached
}

/** A refusal for each name that two of the tasks have. */
function nameRefusalsOf(tasks: readonly Task[]): string[] {
  const names = tasks.map(({ name }) => name)
  return [...new Set(names.filter((name, index) => names.indexOf(name) !== index))].map(
    (name) => `two tasks are named ${name}`
  )
}

/** A task that names another as its teardown. */
type TeardownPair = { readonly owner: string; readonly teardown: string }

/**
 * The order the tasks declare: each after what it depends on, and a teardown after the task that names it and after
 * every task of the run that depends on that one, directly or through others. Also, for each task, the tasks that name
 * it as their teardown, and each such pair.
 */
function declaredEdgesOf(reached: readonly Task[]): {
  edges: PlanEdge[]
  teardownOf: Map<string, string[]>
  teardowns: TeardownPair[]
} {
  const names = reached.map(({ name }) => name)
  const edges: PlanEdge[] = reached.flatMap((task) =>
    task.dependsOn.map((dependency) => ({ before: dependency.name, after: task.name, kind: 'dependsOn' as const }))
  )
  const dependenciesOf = new Map(reached.map((task) => [task.name, task.dependsOn.map(({ name }) => name)]))
  const dependsOnClosure = closureOf(names, (name) => dependenciesOf.get(name)!)
  const teardownOf = new Map<string, string[]>(names.map((name) => [name, []]))
  const teardowns: TeardownPair[] = []
  for (const task of reached) {
    for (const teardown of task.teardown) {
      teardownOf.get(teardown.name)!.push(task.name)
      teardowns.push({ owner: task.name, teardown: teardown.name })
      const before = names.filter((name) => name === task.name || dependsOnClosure.get(name)!.has(task.name))
      edges.push(
        ...before.map((one) => ({
          before: one,
          after: teardown.name,
          kind: 'teardown' as const,
          teardownOf: task.name,
        }))
      )
    }
  }
  return { edges, teardownOf, teardowns }
}

/**
 * A teardown after the task that names it and after everything that comes after that task, through any edge (`edges`,
 * and the teardowns of other tasks), however deep; never through the teardown itself, and not after another teardown
 * of the same task.
 */
function teardownEdgesOf(
  names: readonly string[],
  teardowns: readonly TeardownPair[],
  edges: readonly PlanEdge[]
): PlanEdge[] {
  const comesAfter = (name: string, ownerOfThis: string) => [
    ...edges.filter(({ before }) => before === name).map(({ after }) => after),
    ...teardowns.filter(({ owner }) => owner === name && owner !== ownerOfThis).map(({ teardown }) => teardown),
  ]
  return teardowns.flatMap(({ owner, teardown }) => {
    const before = reachable([owner], (name) => (name === teardown ? [] : comesAfter(name, owner)))
    return names
      .filter((name) => name !== teardown && before.has(name))
      .map((name) => ({ before: name, after: teardown, kind: 'teardown' as const, teardownOf: owner }))
  })
}

/**
 * Writer before reader: an edge for each two tasks where one writes a file the other reads, and nothing declared
 * (`declared`, directly or through others) orders them; a refusal for two that each write what the other reads.
 */
function writerEdgesOf(
  names: readonly string[],
  declared: readonly PlanEdge[],
  run: TasksOfRun
): { edges: PlanEdge[]; refusals: string[] } {
  const declaredClosure = closureOf(names, (name) =>
    declared.filter(({ after }) => after === name).map(({ before }) => before)
  )
  const isDeclared = (a: string, b: string) => declaredClosure.get(a)!.has(b) || declaredClosure.get(b)!.has(a)
  const written = new Map<string, string>()
  const keyOf = (writer: string, reader: string) => JSON.stringify([writer, reader])
  for (const writer of names) {
    for (const reader of names) {
      const file =
        writer === reader || isDeclared(writer, reader) ? undefined : fileWrittenAndRead(writer, reader, run)
      if (file !== undefined) {
        written.set(keyOf(writer, reader), file)
      }
    }
  }
  const edges: PlanEdge[] = []
  const refusals: string[] = []
  for (const [key, file] of written) {
    const [writer, reader] = JSON.parse(key) as [string, string]
    const back = written.get(keyOf(reader, writer))
    if (back === undefined) {
      edges.push({ before: writer, after: reader, kind: 'writesWhatItReads', file })
    } else if (names.indexOf(writer) < names.indexOf(reader)) {
      refusals.push(
        `${writer} and ${reader} each write what the other reads (${reader} reads ${file}, ${writer} reads ${back}): ` +
          'declare their order with dependsOn'
      )
    }
  }
  return { edges, refusals }
}

/**
 * A file that the writer writes and the reader reads: one of the reader's files (its input and config files, and
 * what its input files import) that the writer's output globs name, or else one of the writer's output files that the
 * reader's globs name.
 */
function fileWrittenAndRead(writer: string, reader: string, run: TasksOfRun): string | undefined {
  const writes = resolveGlobs(run.taskOf(writer), 'outputFiles', run.root)
  if (!writes) {
    return undefined
  }
  const reads = [
    ...(resolveGlobs(run.taskOf(reader), 'inputFiles', run.root) ?? []),
    ...(resolveGlobs(run.taskOf(reader), 'configFiles', run.root) ?? []),
  ]
  const { inputFileHashes, configFileHashes, importedFileHashes } = run.filesOf.get(reader)!
  const readerFiles = [
    ...Object.keys(inputFileHashes),
    ...Object.keys(importedFileHashes),
    ...Object.keys(configFileHashes),
  ]
  const writerFiles = Object.keys(run.filesOf.get(writer)!.outputFileHashes)
  return (
    readerFiles.find((file) => matchesGlobs(file, writes, run.root)) ??
    writerFiles.find((file) => matchesGlobs(file, reads, run.root))
  )
}

/** For each name, every name it reaches through `edgesOf`, directly or through others. */
function closureOf(
  names: readonly string[],
  edgesOf: (name: string) => readonly string[]
): Map<string, Set<string>> {
  return new Map(names.map((name) => [name, reachable(edgesOf(name), edgesOf)]))
}

/** The refusal of a cycle (`a, b, a`: each waits on the next), in the order the tasks would run, with its links. */
function cycleRefusalOf(cycle: readonly string[], edges: readonly PlanEdge[]): string {
  const order = [...cycle].reverse()
  const links = order
    .slice(1)
    .map((after, index) => linkText(edges.find((edge) => edge.after === after && edge.before === order[index])!))
  return `a cycle: ${order.join(' -> ')} (${links.join('; ')})`
}

/** Why `after` comes after `before`, in words. */
function linkText(edge: PlanEdge): string {
  if (edge.kind === 'dependsOn') {
    return `${edge.after} depends on ${edge.before}`
  }
  if (edge.kind === 'teardown') {
    return edge.teardownOf === edge.before
      ? `${edge.after} is a teardown of ${edge.before}`
      : `${edge.after} is a teardown of ${edge.teardownOf}, which ${edge.before} depends on`
  }
  return `${edge.after} reads ${edge.file}, which ${edge.before} writes`
}
