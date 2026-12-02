import type { FileGlobs } from './Task'
import type { Granularity } from './Task'
import type { Task } from './Task'
import type { TaskContext } from './Task'

/** What {@link defineTask} takes. Each option is described on {@link Task}. */
export type TaskOptions = {
  readonly name: string
  readonly description?: string
  readonly run?: (context: TaskContext) => void | Promise<void>
  readonly dependsOn?: readonly Task[]
  readonly teardown?: readonly Task[]
  readonly inputFiles?: FileGlobs
  readonly configFiles?: FileGlobs
  readonly outputFiles?: FileGlobs
  /** Default: `'whole'`. */
  readonly granularity?: Granularity
  /** Default: false. */
  readonly isSafeToKill?: boolean
  readonly timeoutMs?: number
  readonly emptyBeforeRun?: readonly string[]
}

const OPTION_NAMES: ReadonlySet<string> = new Set<keyof TaskOptions>([
  'name',
  'description',
  'run',
  'dependsOn',
  'teardown',
  'inputFiles',
  'configFiles',
  'outputFiles',
  'granularity',
  'isSafeToKill',
  'timeoutMs',
  'emptyBeforeRun',
])

const GRANULARITIES: ReadonlySet<unknown> = new Set<Granularity>(['file', 'related', 'whole'])

/** For each option that is checked alone: whether a value given is valid, and what is said when it is not. */
const VALUE_CHECKS: Readonly<Record<string, readonly [(value: unknown) => boolean, string]>> = {
  description: [
    (value) => typeof value === 'string' && !/[\r\n]/.test(value),
    '`description` must be a string of one line',
  ],
  run: [(value) => typeof value === 'function', '`run` must be a function'],
  granularity: [(value) => GRANULARITIES.has(value), "`granularity` must be 'file', 'related' or 'whole'"],
  isSafeToKill: [(value) => typeof value === 'boolean', '`isSafeToKill` must be a boolean'],
  timeoutMs: [
    (value) => typeof value === 'number' && value > 0 && Number.isFinite(value),
    '`timeoutMs` must be a positive number',
  ],
  emptyBeforeRun: [
    (value) => Array.isArray(value) && value.every((one) => typeof one === 'string' && one !== ''),
    '`emptyBeforeRun` must be a list of folders from the root',
  ],
}

/** The tasks that this function made: what `dependsOn` and `teardown` may name. */
const definedTasks = new WeakSet<Task>()

/**
 * Defines a task: checks its options and gives it as a frozen object, with the defaults filled in.
 *
 * @throws {TypeError} If an option is unknown or not as {@link Task} describes it: a name that is empty or has
 * whitespace, a `timeoutMs` that is not a positive number, a `dependsOn` that names something other than a task of
 * this function, file options on a group, and so on.
 */
export function defineTask(options: TaskOptions): Task {
  if (typeof options !== 'object' || options === null) {
    throw new TypeError(`defineTask: expected an object of options, got ${String(options)}`)
  }
  const { name } = options
  if (typeof name !== 'string' || !/^\S+$/.test(name)) {
    throw new TypeError(`defineTask: \`name\` must be a non-empty string without whitespace, got ${String(name)}`)
  }
  const refuse = (message: string): never => {
    throw new TypeError(`defineTask(${name}): ${message}`)
  }
  for (const [key, value] of Object.entries(options)) {
    if (!OPTION_NAMES.has(key)) {
      refuse(`unknown option \`${key}\``)
    }
    const check = VALUE_CHECKS[key]
    if (check && value !== undefined && !check[0](value)) {
      refuse(check[1])
    }
  }
  const { description, run, granularity, isSafeToKill, timeoutMs, emptyBeforeRun = [] } = options
  const dependsOn = tasksOf(options.dependsOn, 'dependsOn', refuse)
  const teardown = tasksOf(options.teardown, 'teardown', refuse)
  const both = dependsOn.find((task) => teardown.includes(task))
  if (both) {
    refuse(`${both.name} is both in \`dependsOn\` and in \`teardown\``)
  }
  const files = filesOf(options, refuse)

  const task: Task = Object.freeze({
    name,
    ...(description === undefined ? {} : { description }),
    ...(run === undefined ? {} : { run }),
    dependsOn,
    teardown,
    ...files,
    granularity: granularity ?? 'whole',
    isSafeToKill: isSafeToKill ?? false,
    ...(timeoutMs === undefined ? {} : { timeoutMs }),
    emptyBeforeRun: Object.freeze([...emptyBeforeRun]),
  })
  definedTasks.add(task)
  return task
}

/** The file options that are given, checked: not on a group, and `granularity` only with `inputFiles`. */
function filesOf(
  options: TaskOptions,
  refuse: (message: string) => never
): Partial<Record<'inputFiles' | 'configFiles' | 'outputFiles', FileGlobs>> {
  const files = {
    inputFiles: globsOf(options.inputFiles, 'inputFiles', refuse),
    configFiles: globsOf(options.configFiles, 'configFiles', refuse),
    outputFiles: globsOf(options.outputFiles, 'outputFiles', refuse),
  }
  const given = Object.entries(files).filter(([, value]) => value !== undefined)
  if (options.run === undefined && given.length > 0) {
    refuse(`a group (a task without \`run\`) cannot have \`${given[0][0]}\``)
  }
  if (options.granularity !== undefined && files.inputFiles === undefined) {
    refuse('`granularity` needs `inputFiles`: it says how the result depends on them')
  }
  return Object.fromEntries(given)
}

/** A frozen copy of a list of tasks made by {@link defineTask}. */
function tasksOf(value: unknown, key: string, refuse: (message: string) => never): readonly Task[] {
  if (value === undefined) {
    return Object.freeze([])
  }
  if (!Array.isArray(value) || !value.every((one: Task) => definedTasks.has(one))) {
    return refuse(`\`${key}\` must be a list of tasks made by defineTask`)
  }
  return Object.freeze([...(value as Task[])])
}

/** The globs as given: a function as it is, a list as a frozen copy. */
function globsOf(value: unknown, key: string, refuse: (message: string) => never): FileGlobs | undefined {
  if (value === undefined || typeof value === 'function') {
    return value as FileGlobs | undefined
  }
  const isGlob = (one: unknown) => typeof one === 'string' && one !== '' && one !== '!'
  return !Array.isArray(value) || value.length === 0 || !value.every(isGlob)
    ? refuse(`\`${key}\` must be a non-empty list of globs, or a function that gives them`)
    : Object.freeze([...(value as string[])])
}
