import type { FileGlobs } from './types/FileGlobs'
import type { Granularity } from './types/Granularity'
import type { Task } from './types/Task'
import type { TaskOptions } from './types/TaskOptions'

const OPTION_NAMES: ReadonlySet<string> = new Set<keyof TaskOptions>([
  'name',
  'alias',
  'summary',
  'description',
  'run',
  'dependsOn',
  'teardown',
  'after',
  'inputFiles',
  'configFiles',
  'outputFiles',
  'granularity',
  'isSafeToKill',
  'timeoutMs',
  'emptyBeforeRun',
  'fixable',
  'takesToolArgs',
])

const FIXABLE_NAMES: ReadonlySet<string> = new Set(['outputFiles', 'after'])

const GRANULARITIES: ReadonlySet<unknown> = new Set<Granularity>(['file', 'related', 'whole'])

/** For each option that is checked alone: whether a value given is valid, and what is said when it is not. */
const VALUE_CHECKS: Readonly<Record<string, readonly [(value: unknown) => boolean, string]>> = {
  alias: [
    (value) => {
      return typeof value === 'string' && /^\S+$/.test(value)
    },
    '`alias` must be a non-empty string without whitespace',
  ],
  summary: [isOneLine, '`summary` must be a string of one line'],
  description: [
    (value) => {
      return isOneLine(value) || (Array.isArray(value) && value.length > 0 && value.every(isOneLine))
    },
    '`description` must be a line of text, or a list of them',
  ],
  run: [
    (value) => {
      return typeof value === 'function'
    },
    '`run` must be a function',
  ],
  granularity: [
    (value) => {
      return GRANULARITIES.has(value)
    },
    "`granularity` must be 'file', 'related' or 'whole'",
  ],
  isSafeToKill: [
    (value) => {
      return typeof value === 'boolean'
    },
    '`isSafeToKill` must be a boolean',
  ],
  takesToolArgs: [
    (value) => {
      return typeof value === 'boolean'
    },
    '`takesToolArgs` must be a boolean',
  ],
  timeoutMs: [
    (value) => {
      return typeof value === 'number' && value > 0 && Number.isFinite(value)
    },
    '`timeoutMs` must be a positive number',
  ],
  emptyBeforeRun: [
    (value) => {
      return (
        Array.isArray(value) &&
        value.every((one) => {
          return typeof one === 'string' && one !== ''
        })
      )
    },
    '`emptyBeforeRun` must be a list of folders from the root',
  ],
}

function isOneLine(value: unknown): boolean {
  return typeof value === 'string' && !/[\r\n]/.test(value)
}

/** The tasks that this function made: what `dependsOn`, `teardown`, `after` and `fixable.after` may name. */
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
  refuseUnknownOptionsAndInvalidValues(options, refuse)
  const { alias, summary, description, run, granularity, isSafeToKill, timeoutMs, emptyBeforeRun = [] } = options
  if (run === undefined && options.takesToolArgs) {
    refuse('a group (a task without `run`) starts no tool: it cannot have `takesToolArgs`')
  }
  const dependsOn = tasksOf(options.dependsOn, 'dependsOn', refuse)
  const teardown = tasksOf(options.teardown, 'teardown', refuse)
  const after = tasksOf(options.after, 'after', refuse)
  const fixable = fixableOf(options, refuse)
  refuseInBoth({ dependsOn, teardown, after, ...fixable }, refuse)
  const files = filesOf(options, refuse)

  const task: Task = Object.freeze({
    name,
    ...(alias === undefined ? {} : { alias }),
    ...(summary === undefined ? {} : { summary }),
    ...(description === undefined ? {} : { description: [description].flat().join('\n') }),
    ...(run === undefined ? {} : { run }),
    dependsOn,
    teardown,
    after,
    ...files,
    granularity: granularity ?? 'whole',
    isSafeToKill: isSafeToKill ?? false,
    ...(timeoutMs === undefined ? {} : { timeoutMs }),
    emptyBeforeRun: Object.freeze([...emptyBeforeRun]),
    ...fixable,
    takesToolArgs: options.takesToolArgs ?? false,
  })
  definedTasks.add(task)
  return task
}

/** An option that {@link defineTask} does not know, or a value that fails the check of its option. */
function refuseUnknownOptionsAndInvalidValues(options: TaskOptions, refuse: (message: string) => never): void {
  for (const [key, value] of Object.entries(options)) {
    if (!OPTION_NAMES.has(key)) {
      refuse(`unknown option \`${key}\``)
    }
    const check = VALUE_CHECKS[key]
    if (check && value !== undefined && !check[0](value)) {
      refuse(check[1])
    }
  }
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
  const given = Object.entries(files).filter(([, value]) => {
    return value !== undefined
  })
  if (options.run === undefined && given.length > 0) {
    refuse(`a group (a task without \`run\`) cannot have \`${given[0][0]}\``)
  }
  if (options.granularity !== undefined && files.inputFiles === undefined) {
    refuse('`granularity` needs `inputFiles`: it says how the result depends on them')
  }
  return Object.fromEntries(given)
}

/** A task that is in two lists that cannot share one. */
function refuseInBoth(
  { dependsOn, teardown, after, fixable }: Pick<Task, 'dependsOn' | 'teardown' | 'after' | 'fixable'>,
  refuse: (message: string) => never
): void {
  const fixAfter = fixable?.after ?? []
  const pairs = [
    [dependsOn, 'dependsOn', teardown, 'teardown'],
    [dependsOn, 'dependsOn', after, 'after'],
    [dependsOn, 'dependsOn', fixAfter, 'fixable.after'],
    [after, 'after', fixAfter, 'fixable.after'],
  ] as const
  for (const [tasks, key, others, otherKey] of pairs) {
    const both = tasks.find((task) => {
      return others.includes(task)
    })
    if (both) {
      refuse(`${both.name} is both in \`${key}\` and in \`${otherKey}\``)
    }
  }
}

/** `fixable` when it is given, checked and frozen, with `after` filled in. */
function fixableOf(options: TaskOptions, refuse: (message: string) => never): Pick<Task, 'fixable'> {
  const { fixable } = options
  if (fixable === undefined) {
    return {}
  }
  if (typeof fixable !== 'object' || fixable === null || Array.isArray(fixable)) {
    return refuse('`fixable` must be an object')
  }
  const unknown = Object.keys(fixable).find((key) => {
    return !FIXABLE_NAMES.has(key)
  })
  if (unknown !== undefined) {
    refuse(`unknown option \`fixable.${unknown}\``)
  }
  if (options.run === undefined) {
    refuse('a group (a task without `run`) cannot have `fixable`')
  }
  const outputFiles = globsOf(fixable.outputFiles, 'fixable.outputFiles', refuse)
  return {
    fixable: Object.freeze({
      ...(outputFiles === undefined ? {} : { outputFiles }),
      after: tasksOf(fixable.after, 'fixable.after', refuse),
    }),
  }
}

/** A frozen copy of a list of tasks made by {@link defineTask}. */
function tasksOf(value: unknown, key: string, refuse: (message: string) => never): readonly Task[] {
  if (value === undefined) {
    return Object.freeze([])
  }
  if (
    !Array.isArray(value) ||
    !value.every((one: Task) => {
      return definedTasks.has(one)
    })
  ) {
    return refuse(`\`${key}\` must be a list of tasks made by defineTask`)
  }
  return Object.freeze([...(value as Task[])])
}

/** The globs as given: a function as it is, a list as a frozen copy. */
function globsOf(value: unknown, key: string, refuse: (message: string) => never): FileGlobs | undefined {
  if (value === undefined || typeof value === 'function') {
    return value as FileGlobs | undefined
  }
  const isGlob = (one: unknown) => {
    return typeof one === 'string' && one !== '' && one !== '!'
  }
  return !Array.isArray(value) || value.length === 0 || !value.every(isGlob)
    ? refuse(`\`${key}\` must be a non-empty list of globs, or a function that gives them`)
    : Object.freeze([...(value as string[])])
}
