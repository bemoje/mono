import { Minimatch } from 'minimatch'
import type { Plan } from './types/Plan'
import type { PlanEdge } from './types/PlanEdge'
import type { PlanNote } from './types/PlanNote'
import type { PlanRunOptions } from './types/PlanRunOptions'
import type { Task } from './types/Task'
import type { TaskFilesNow } from './types/TaskFilesNow'
import { decideTask } from './decideTask'
import { defaultRecordFile } from './defaultRecordFile'
import { expandGlobs } from './expandGlobs'
import { findCycle } from '@bemoje/queue/findCycle'
import { foldersToEmptyOf } from './internal/foldersToEmptyOf'
import fs from 'fs-extra'
import { globMatcher } from './internal/globMatcher'
import { hashTaskFiles } from './hashTaskFiles'
import { ignoreOfRun } from './internal/ignoreOfRun'
import { isCaseInsensitive } from './internal/isCaseInsensitive'
import { normalizeGlob } from './internal/normalizeGlob'
import { normalizeImportGraph } from './internal/normalizeImportGraph'
import { pathFromRoot } from './internal/pathFromRoot'
import { reachable } from './internal/reachable'
import { readTaskRecord } from './readTaskRecord'
import { resolveGlobs } from './internal/resolveGlobs'
import { taskInMode } from './internal/taskInMode'
import { toolArgsRefusalsOf } from './internal/toolArgsRefusalsOf'
import { topologicalOrder } from '@bemoje/queue/topologicalOrder'
import upath from 'upath'

/** The tasks of a run by name, with the files of each as they are now. */
type TasksOfRun = {
  readonly root: string
  readonly taskOf: (name: string) => Task
  /** What holds for a task with fix on or off, as the run has it. */
  readonly inModeOf: (name: string) => ReturnType<typeof taskInMode>
  readonly filesOf: ReadonlyMap<string, Required<TaskFilesNow>>
}

/**
 * Works out a run before it starts, from the files as they are now: the tasks in it, their order, why the run would be
 * refused, and what each task would do.
 *
 * @remarks
 * The order: a task comes after what it depends on; a teardown after the task that names it and everything in the run
 * that depends on that task; and a task that writes a file another reads (its input or config files, and for a
 * `'related'` task what its input files import) before that one, found with the files on disk, both ways. Where the
 * folder that an output glob of the writer writes in is not there yet (or is empty), the writer also comes first when a
 * glob of the reader could match a file in it. A task comes after one of its `after` that is in the run, which `after`
 * does not bring in. Where what the tasks declare (`dependsOn`, `teardown`, `after`, directly or through others) orders
 * two tasks, in either direction, nothing is added. Two tasks that each write what the other reads, with no declared
 * order, run one after the other (`'writesEachOther'`): in the order the other edges and the teardowns give them, else
 * as they are named, unless that makes a cycle. Where nothing orders tasks, the order they are named and reached in
 * stands. With `isFix`, a fixable task also writes `fixable.outputFiles` and comes after `fixable.after`.
 *
 * Refused: two tasks of one name; a cycle; a folder of `emptyBeforeRun` that is not inside the root; a glob of the
 * selection that matches no file; and tool arguments for other than one task named that takes them (`takesToolArgs`).
 * That task is never skipped by the record.
 *
 * Noted (`notes`): a glob of a task's input or config files that matches no file; a task that reads what one that what
 * is declared, or the order of such a pair, puts after it writes, which may then run it again; and the first of such
 * pairs, with the tasks after it, as it may have to come last.
 *
 * The folders that the named tasks empty before the run are taken as emptied: their files are gone, and so is the
 * record when it is in one. Nothing is removed here. The record file is never among a task's files. The import graph
 * is taken in any form: its paths are made as the lib keeps them (from the root, forward slashes, the case on disk).
 */
export async function planRun(options: PlanRunOptions): Promise<Plan> {
  const root = upath.resolve(options.root)
  const importGraph = options.importGraph && normalizeImportGraph(options.importGraph, root)
  const selection = options.selection ?? []
  const isForced = options.isForced ?? false
  const isFix = options.isFix ?? false
  const toolArgs = options.toolArgs ?? []
  const planOf = (
    refusals: string[],
    foldersToEmpty: string[],
    tasks: Plan['tasks'] = [],
    notes: PlanNote[] = []
  ): Plan => {
    return {
      root,
      selection,
      isForced,
      isFix,
      toolArgs,
      hasImportGraph: importGraph !== undefined,
      foldersToEmpty,
      refusals,
      notes,
      tasks,
    }
  }

  const reached = reach(options.tasks)
  const nameRefusals = nameRefusalsOf(reached)
  if (nameRefusals.length > 0) {
    return planOf(nameRefusals, [])
  }
  const byName = new Map(
    reached.map((task) => {
      return [task.name, task]
    })
  )
  const names = reached.map(({ name }) => {
    return name
  })
  const { foldersToEmpty, refusals } = foldersToEmptyOf(options.tasks, root)
  refusals.push(...toolArgsRefusalsOf(options.tasks, toolArgs))
  const isEmptied = (file: string) => {
    return foldersToEmpty.some((folder) => {
      return file === folder || file.startsWith(`${folder}/`)
    })
  }

  // The files of every task as they are now, as if the folders to empty were emptied; never the record file
  const recordFile = pathFromRoot(options.recordFile ?? defaultRecordFile, root)
  const ignore = ignoreOfRun(options.ignore, recordFile, root)
  refusals.push(...(await selectionRefusalsOf(selection, root, ignore)))
  const hashCache = options.hashCache ?? new Map<string, Promise<string | undefined>>()
  const filesOf = new Map<string, Required<TaskFilesNow>>()
  const kept = (hashes: Record<string, string>) => {
    return Object.fromEntries(
      Object.entries(hashes).filter(([file]) => {
        return !isEmptied(file)
      })
    )
  }
  for (const task of reached) {
    const files = await hashTaskFiles(task, {
      root,
      hashCache,
      ignore,
      ...(importGraph ? { importGraph } : {}),
    })
    filesOf.set(task.name, {
      inputFileHashes: kept(files.inputFileHashes),
      configFileHashes: kept(files.configFileHashes),
      outputFileHashes: kept(files.outputFileHashes),
      importedFileHashes: kept(files.importedFileHashes),
    })
  }
  const inMode = new Map(
    reached.map((task) => {
      return [task.name, taskInMode(task, isFix)]
    })
  )
  const run: TasksOfRun = {
    root,
    taskOf: (name) => {
      return byName.get(name)!
    },
    inModeOf: (name) => {
      return inMode.get(name)!
    },
    filesOf,
  }
  const notes = await notesOf(reached, run, ignore)

  // What the tasks declare decides which writers and readers are ordered; a teardown then comes after all that comes
  // after the task that names it, through any edge
  const declared = declaredEdgesOf(reached, run)
  const written = writerEdgesOf(names, beforeOf(names, declared.edges), run)
  const declaredOrder = declared.edges.filter(({ kind }) => {
    return kind !== 'teardown'
  })
  const orderEdges = [...declaredOrder, ...written.edges]
  const mutual = orderMutual(names, written.mutual, { teardowns: declared.teardowns, edges: orderEdges })
  const mutualEdges = mutual.map(mutualEdgeOf)
  const teardownEdges = teardownEdgesOf(names, declared.teardowns, [...orderEdges, ...mutualEdges])
  const edges = [...declaredOrder, ...teardownEdges, ...written.edges, ...mutualEdges]
  const { teardownOf } = declared
  notes.push(
    ...mayRunAgainOf(names, beforeOf(names, [...declared.edges, ...mutualEdges]), run),
    ...runsBeforeWritersOf(names, mutual)
  )
  const waitsOn = waitsOnOf(edges)
  const cycle = findCycle(names, waitsOn)
  if (cycle) {
    refusals.push(cycleRefusalOf(cycle, edges))
  }
  if (refusals.length > 0) {
    return planOf(refusals, foldersToEmpty)
  }

  const record = isEmptied(recordFile) ? { passed: {} } : readTaskRecord(upath.resolve(root, recordFile))
  const ordered = topologicalOrder(names, waitsOn)
  const position = new Map(
    ordered.map((name, index) => {
      return [name, index]
    })
  )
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
          .filter(({ after }) => {
            return after === name
          })
          .sort((a, b) => {
            return position.get(a.before)! - position.get(b.before)!
          }),
        decision: decideTask({
          task,
          entry: Object.hasOwn(record.passed, name) ? record.passed[name] : undefined,
          files: filesOf.get(name)!,
          selection,
          root,
          isForced,
          isTeardown: teardownOf.get(name)!.length > 0,
          hasToolArgs: toolArgs.length > 0 && named.has(task),
          ...(importGraph ? { importGraph } : {}),
        }),
      }
    }),
    notes
  )
}

/** A refusal for each glob of the selection that matches no file, and no folder with a file in it. */
async function selectionRefusalsOf(
  selection: readonly string[],
  root: string,
  ignore: readonly string[]
): Promise<string[]> {
  const refusals: string[] = []
  for (const glob of selection.filter((one) => {
    return !one.startsWith('!')
  })) {
    const normalized = normalizeGlob(glob)
    if ((await expandGlobs([normalized, `${normalized}/**`], { root, ignore })).length === 0) {
      refusals.push(`the selection glob ${glob} matches no file`)
    }
  }
  return refusals
}

/**
 * A note for each glob of a task's input or config files that matches no file, and could not match a file that a task
 * of the run may write: one in the fixed leading folder of an output glob (the same partial matching as orders a
 * writer before a reader). A glob that matches one of the files the task was found to have does; only one that matches
 * none of them is looked for on disk.
 */
async function notesOf(reached: readonly Task[], run: TasksOfRun, ignore: readonly string[]): Promise<PlanNote[]> {
  const writtenIn = reached
    .flatMap((task) => {
      return run.inModeOf(task.name).outputGlobs(run.root).flat()
    })
    .flatMap((glob) => {
      return fixedFoldersOf(normalizeGlob(glob))
    })
  const notes: PlanNote[] = []
  for (const task of reached) {
    const { inputFileHashes, configFileHashes } = run.filesOf.get(task.name)!
    const files = [...Object.keys(inputFileHashes), ...Object.keys(configFileHashes)]
    for (const option of ['inputFiles', 'configFiles'] as const) {
      for (const glob of (resolveGlobs(task, option, run.root) ?? []).filter((one) => {
        return !one.startsWith('!')
      })) {
        const isFound = files.some(globMatcher([glob], run.root)) || writtenIn.some(couldMatchIn([glob], run.root))
        if (!isFound && (await expandGlobs([glob], { root: run.root, ignore })).length === 0) {
          notes.push({ kind: 'matchesNoFile', task: task.name, option, glob })
        }
      }
    }
  }
  return notes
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
  const names = tasks.map(({ name }) => {
    return name
  })
  return [
    ...new Set(
      names.filter((name, index) => {
        return names.indexOf(name) !== index
      })
    ),
  ].map((name) => {
    return `two tasks are named ${name}`
  })
}

/** A task that names another as its teardown. */
type TeardownPair = { readonly owner: string; readonly teardown: string }

/**
 * The order the tasks declare: each after what it depends on and what of its `after` is in the run, and a teardown
 * after the task that names it and after every task of the run that depends on that one, directly or through others.
 * Also, for each task, the tasks that name it as their teardown, and each such pair.
 */
function declaredEdgesOf(
  reached: readonly Task[],
  run: TasksOfRun
): {
  edges: PlanEdge[]
  teardownOf: Map<string, string[]>
  teardowns: TeardownPair[]
} {
  const names = reached.map(({ name }) => {
    return name
  })
  const edges: PlanEdge[] = reached.flatMap((task) => {
    return [
      ...task.dependsOn.map((dependency) => {
        return { before: dependency.name, after: task.name, kind: 'dependsOn' as const }
      }),
      ...run
        .inModeOf(task.name)
        .after.filter((other) => {
          return reached.includes(other)
        })
        .map((other) => {
          return { before: other.name, after: task.name, kind: 'after' as const }
        }),
    ]
  })
  const dependenciesOf = new Map(
    reached.map((task) => {
      return [
        task.name,
        task.dependsOn.map(({ name }) => {
          return name
        }),
      ]
    })
  )
  const dependsOnClosure = closureOf(names, (name) => {
    return dependenciesOf.get(name)!
  })
  const teardownOf = new Map<string, string[]>(
    names.map((name) => {
      return [name, []]
    })
  )
  const teardowns: TeardownPair[] = []
  for (const task of reached) {
    for (const teardown of task.teardown) {
      teardownOf.get(teardown.name)!.push(task.name)
      teardowns.push({ owner: task.name, teardown: teardown.name })
      const before = names.filter((name) => {
        return name === task.name || dependsOnClosure.get(name)!.has(task.name)
      })
      edges.push(
        ...before.map((one) => {
          return {
            before: one,
            after: teardown.name,
            kind: 'teardown' as const,
            teardownOf: task.name,
          }
        })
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
  const comesAfter = (name: string, ownerOfThis: string) => {
    return [
      ...edges
        .filter(({ before }) => {
          return before === name
        })
        .map(({ after }) => {
          return after
        }),
      ...teardowns
        .filter(({ owner }) => {
          return owner === name && owner !== ownerOfThis
        })
        .map(({ teardown }) => {
          return teardown
        }),
    ]
  }
  return teardowns.flatMap(({ owner, teardown }) => {
    const before = reachable([owner], (name) => {
      return name === teardown ? [] : comesAfter(name, owner)
    })
    return names
      .filter((name) => {
        return name !== teardown && before.has(name)
      })
      .map((name) => {
        return { before: name, after: teardown, kind: 'teardown' as const, teardownOf: owner }
      })
  })
}

/** For each task, the tasks that the edges put before it, directly or through others. */
function beforeOf(names: readonly string[], edges: readonly PlanEdge[]): Map<string, Set<string>> {
  return closureOf(names, waitsOnOf(edges))
}

/** For a task, the tasks that the edges put right before it. */
function waitsOnOf(edges: readonly PlanEdge[]): (name: string) => string[] {
  return (name) => {
    return edges
      .filter(({ after }) => {
        return after === name
      })
      .map(({ before }) => {
        return before
      })
  }
}

/**
 * A note for each task that reads a file which a task that what is declared, or the order of two that each write what
 * the other reads, puts after it may write (`before`): the first such.
 */
function mayRunAgainOf(
  names: readonly string[],
  before: ReadonlyMap<string, ReadonlySet<string>>,
  run: TasksOfRun
): PlanNote[] {
  return names.flatMap((reader) => {
    for (const writer of names) {
      const file = before.get(writer)!.has(reader) ? fileWrittenAndRead(writer, reader, run) : undefined
      if (file !== undefined) {
        return [{ kind: 'mayRunAgain' as const, task: reader, writer, file }]
      }
    }
    return []
  })
}

/** Two tasks that each write what the other reads, and nothing declared orders. */
type MutualWriters = {
  readonly first: string
  readonly second: string
  /** A file that the first writes and the second reads. */
  readonly file: string
  /** A file that the second writes and the first reads. */
  readonly back: string
}

/**
 * Each pair of tasks that each write what the other reads, in the order the edges and the teardowns give them, else as
 * they are named, unless that makes a cycle and the other way does not. The order of each pair counts for the next.
 */
function orderMutual(
  names: readonly string[],
  mutual: readonly MutualWriters[],
  given: { readonly teardowns: readonly TeardownPair[]; readonly edges: readonly PlanEdge[] }
): MutualWriters[] {
  const ordered: MutualWriters[] = []
  const isAcyclicWith = (pair: MutualWriters) => {
    const edges = [...given.edges, ...[...ordered, pair].map(mutualEdgeOf)]
    const withTeardowns = [...edges, ...teardownEdgesOf(names, given.teardowns, edges)]
    return findCycle(names, waitsOnOf(withTeardowns)) === undefined
  }
  for (const pair of mutual) {
    const turned = { first: pair.second, second: pair.first, file: pair.back, back: pair.file }
    ordered.push(isAcyclicWith(pair) || !isAcyclicWith(turned) ? pair : turned)
  }
  return ordered
}

function mutualEdgeOf({ first, second, file }: MutualWriters): PlanEdge {
  return { before: first, after: second, kind: 'writesEachOther', file }
}

/**
 * A note for each task that runs before tasks that each write what it reads and read what it writes, with those tasks
 * as they are named, and a file that the first of them writes and the task reads.
 */
function runsBeforeWritersOf(names: readonly string[], mutual: readonly MutualWriters[]): PlanNote[] {
  return names.flatMap((task) => {
    const pairs = mutual.filter(({ first }) => {
      return first === task
    })
    const writers = names.filter((name) => {
      return pairs.some(({ second }) => {
        return second === name
      })
    })
    if (writers.length === 0) {
      return []
    }
    const { back } = pairs.find(({ second }) => {
      return second === writers[0]
    })!
    return [{ kind: 'runsBeforeWriters' as const, task, writers, file: back }]
  })
}

/**
 * Writer before reader: an edge for each two tasks where one writes a file the other reads, and nothing declared
 * (`declaredBefore`) orders them; for two that each write what the other reads, no edge but a pair, the first as named.
 */
function writerEdgesOf(
  names: readonly string[],
  declaredBefore: ReadonlyMap<string, ReadonlySet<string>>,
  run: TasksOfRun
): { edges: PlanEdge[]; mutual: MutualWriters[] } {
  const isDeclared = (a: string, b: string) => {
    return declaredBefore.get(a)!.has(b) || declaredBefore.get(b)!.has(a)
  }
  const written = new Map<string, string>()
  const keyOf = (writer: string, reader: string) => {
    return JSON.stringify([writer, reader])
  }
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
  const mutual: MutualWriters[] = []
  for (const [key, file] of written) {
    const [writer, reader] = JSON.parse(key) as [string, string]
    const back = written.get(keyOf(reader, writer))
    if (back === undefined) {
      edges.push({ before: writer, after: reader, kind: 'writesWhatItReads', file })
    } else if (names.indexOf(writer) < names.indexOf(reader)) {
      mutual.push({ first: writer, second: reader, file, back })
    }
  }
  return { edges, mutual }
}

/**
 * A file that the writer writes and the reader reads: one of the reader's files (its input and config files, and
 * what its input files import) that the writer's output globs name, or else one of the writer's output files that the
 * reader's globs name. Else, when the folder that an output glob of the writer writes in is not there yet (or is
 * empty), and a glob of the reader could match a file in it, that output glob: there are no files to test with yet.
 */
function fileWrittenAndRead(writer: string, reader: string, run: TasksOfRun): string | undefined {
  const writes = run.inModeOf(writer).outputGlobs(run.root)
  if (writes.length === 0) {
    return undefined
  }
  const readGlobs = [
    resolveGlobs(run.taskOf(reader), 'inputFiles', run.root) ?? [],
    resolveGlobs(run.taskOf(reader), 'configFiles', run.root) ?? [],
  ]
  const { inputFileHashes, configFileHashes, importedFileHashes } = run.filesOf.get(reader)!
  const readerFiles = [
    ...Object.keys(inputFileHashes),
    ...Object.keys(importedFileHashes),
    ...Object.keys(configFileHashes),
  ]
  const isWritten = run.inModeOf(writer).writesOf(run.root)
  // Its output files hashed are those of `fixable` too: only those it writes in this run count
  const writerFiles = Object.keys(run.filesOf.get(writer)!.outputFileHashes).filter(isWritten)
  const reads = readGlobs.map((globs) => {
    return globMatcher(globs, run.root)
  })
  return (
    readerFiles.find(isWritten) ??
    writerFiles.find((file) => {
      return reads.some((isRead) => {
        return isRead(file)
      })
    }) ??
    writtenInFolderNotThere(writes.flat(), readGlobs.flat(), run.root)
  )
}

/**
 * An output glob whose fixed leading folder is not there yet or is empty, and in which a read glob could match a file;
 * undefined when there is none. A glob at the root, absolute or outside the root has no such folder.
 */
function writtenInFolderNotThere(
  writes: readonly string[],
  reads: readonly string[],
  root: string
): string | undefined {
  const couldRead = couldMatchIn(reads, root)
  return writes.map(normalizeGlob).find((glob) => {
    return fixedFoldersOf(glob).some((folder) => {
      return folder !== '' && isNotThereOrEmpty(upath.join(root, folder)) && couldRead(folder)
    })
  })
}

/**
 * Whether one of the globs (from the root) could match a file in a folder, by minimatch's partial matching: the folder
 * could be the start of a path the glob matches. Any glob could match a file in the root (`''`). None could in a
 * folder that the globs leave out as a whole: one that a `!` glob for everything in a folder (`!out/**`, `!out`) names,
 * or one below it. A `!` glob that leaves out only some files of a folder leaves the others to be matched.
 */
function couldMatchIn(globs: readonly string[], root: string): (folder: string) => boolean {
  const nocase = isCaseInsensitive(root)
  const fromRoot = (glob: string) => {
    return !upath.isAbsolute(glob) && !glob.startsWith('..')
  }
  const normalized = globs.map(normalizeGlob)
  const matchers = normalized
    .filter((glob) => {
      return !glob.startsWith('!') && fromRoot(glob)
    })
    .flatMap(withFolder)
    .map((glob) => {
      return new Minimatch(glob, { dot: true, nocase, partial: true })
    })
  // Each glob that leaves out everything in a folder, as the folder itself and as what is below it
  const leftOut = normalized
    .filter((glob) => {
      return glob.startsWith('!')
    })
    .map((glob) => {
      return glob.slice(1)
    })
    .filter(fromRoot)
    .flatMap(withFolder)
    .flatMap((glob) => {
      return glob.endsWith('/**') ? [glob.slice(0, -'/**'.length), glob] : []
    })
    .map((glob) => {
      return new Minimatch(glob, { dot: true, nocase })
    })
  return (folder) => {
    return (
      folder === '' ||
      (!leftOut.some((matcher) => {
        return matcher.match(folder)
      }) &&
        matchers.some((matcher) => {
          return matcher.match(folder, true)
        }))
    )
  }
}

/** A glob without wildcards names a file or a folder: it names what is in the folder too. */
function withFolder(glob: string): string[] {
  return new Minimatch(glob).hasMagic() ? [glob] : [glob, `${glob}/**`]
}

/**
 * The folders, from the root, that a glob writes in before its first wildcard (one for each brace alternative; `''` is
 * the root). A glob without wildcards is written in the folder above it. An absolute glob, or one outside the root, has
 * none.
 */
function fixedFoldersOf(glob: string): string[] {
  if (glob.startsWith('!') || upath.isAbsolute(glob) || glob.startsWith('..')) {
    return []
  }
  return new Minimatch(glob, { dot: true }).set.map((parts) => {
    const firstWildcard = parts.findIndex((part) => {
      return typeof part !== 'string'
    })
    const fixed = firstWildcard === -1 ? parts.slice(0, -1) : parts.slice(0, firstWildcard)
    return (fixed as string[]).join('/')
  })
}

function isNotThereOrEmpty(folder: string): boolean {
  try {
    return fs.readdirSync(folder).length === 0
  } catch {
    return true
  }
}

/** For each name, every name it reaches through `edgesOf`, directly or through others. */
function closureOf(
  names: readonly string[],
  edgesOf: (name: string) => readonly string[]
): Map<string, Set<string>> {
  return new Map(
    names.map((name) => {
      return [name, reachable(edgesOf(name), edgesOf)]
    })
  )
}

/** The refusal of a cycle (`a, b, a`: each waits on the next), in the order the tasks would run, with its links. */
function cycleRefusalOf(cycle: readonly string[], edges: readonly PlanEdge[]): string {
  const order = [...cycle].reverse()
  const links = order.slice(1).map((after, index) => {
    return linkText(
      edges.find((edge) => {
        return edge.after === after && edge.before === order[index]
      })!
    )
  })
  return `a cycle: ${order.join(' -> ')} (${links.join('; ')})`
}

/** Why `after` comes after `before`, in words. */
function linkText(edge: PlanEdge): string {
  if (edge.kind === 'dependsOn') {
    return `${edge.after} depends on ${edge.before}`
  }
  if (edge.kind === 'after') {
    return `${edge.after} runs after ${edge.before}`
  }
  if (edge.kind === 'teardown') {
    return edge.teardownOf === edge.before
      ? `${edge.after} is a teardown of ${edge.before}`
      : `${edge.after} is a teardown of ${edge.teardownOf}, which ${edge.before} depends on`
  }
  if (edge.kind === 'writesEachOther') {
    return `${edge.after} reads ${edge.file}, which ${edge.before} writes, and each writes what the other reads`
  }
  return `${edge.after} reads ${edge.file}, which ${edge.before} writes`
}
