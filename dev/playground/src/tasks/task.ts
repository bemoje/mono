import type { AnyState } from './defineState'
import type { ParseOutcome } from './parser'
import type { StateReadDeclaration } from './defineState'
import type { StateReading } from './defineState'
import type { TaskArguments } from './plainData'
import type { TaskParser } from './parser'
import type { TaskResult } from './plainData'
import { noArgumentsParser } from './parser'
/**
 * A task: a declaration around one function (design 4.2). It holds no logic, only how its command-line arguments are
 * parsed, how its function is called, and what the runner must know of it. The types of its arguments come from its
 * parser, the type of its result from its function, and a dependency's arguments are checked against that task's
 * parameters.
 */
import path from 'node:path'
import { toStateReadings } from './defineState'

/**
 * The mark of a task. `Symbol.for`, so that two copies of this module (two URLs of one file) know each other's tasks.
 */
const TASK_BRAND: unique symbol = Symbol.for('tools/tasks: a task')

/** Tasks a field names: written as a list, or as a function giving it, for tasks that import each other. */
export type TaskList = readonly AnyTask[] | (() => readonly AnyTask[])

/**
 * Files a field names, as globs relative to the root: written as a list, or as a function of the task's arguments
 * giving the list, for a task whose files depend on what it is asked to do.
 */
export type FileGlobs<Arguments extends TaskArguments> =
  | readonly string[]
  | ((...taskArguments: Arguments) => readonly string[])

/**
 * A task bound to its arguments while their type is still known, so that the runner can start it without knowing that
 * type: its function called with them, its dependencies with their arguments, and the files it reads and writes with
 * them. The runner holds one for every invocation.
 */
export interface TypedInvocation<Result> {
  readonly task: AnyTask
  readonly taskArguments: TaskArguments
  /** Calls the task's function with the arguments. */
  readonly run: () => Promise<Result>
  /** The task's dependencies, each bound to the arguments made from these. */
  readonly dependencies: () => readonly TypedDependency[]
  /** The globs of the files it reads beyond its imports, with these arguments (its task's `inputFiles`). */
  readonly inputFiles: readonly string[]
  /** The globs of the files it writes, with these arguments (its task's `outputFiles`). */
  readonly outputFiles: readonly string[]
}

/** A dependency of an invocation: the task, bound to its arguments when the dependent gave some, and its condition. */
export interface TypedDependency {
  readonly task: AnyTask
  /**
   * The dependency bound to the arguments the dependent gave; undefined when it gave none, so it runs with no
   * arguments.
   */
  readonly typedInvocation: TypedInvocation<TaskResult> | undefined
  /** The condition, asked when its turn comes: the dependency holds only when it returns true. */
  readonly onlyWhen: (() => boolean) | undefined
}

/**
 * A dependency as a task declares it in `dependsOn` (design 5.1), before the dependent's own arguments (`OwnArguments`)
 * are known: the task depended on, how its arguments are made from the dependent's, and its condition.
 */
export interface Dependency<OwnArguments extends TaskArguments> {
  readonly task: AnyTask
  /** Binds the dependency to arguments made from the dependent's own; undefined when it runs with no arguments. */
  readonly invocationFor: ((...ownArguments: OwnArguments) => TypedInvocation<TaskResult>) | undefined
  /** The condition, asked when its turn comes: the dependency holds only when it returns true. */
  readonly onlyWhen: ((...ownArguments: OwnArguments) => boolean) | undefined
}

/**
 * The function that `dependsOn` is given to declare a dependency with arguments, checked by the compiler.
 * `taskArguments` are the arguments of the task depended on, given as they are or made from the dependent's own
 * (`(...ownArguments) => [...]`); `onlyWhen` is a condition, so that the dependency holds only when it returns true.
 */
export type DependencyMaker<OwnArguments extends TaskArguments> = <
  DependencyArguments extends TaskArguments,
  DependencyResult extends TaskResult,
>(
  task: Task<DependencyArguments, DependencyResult>,
  dependencyOptions: {
    readonly taskArguments?: NoInfer<
      DependencyArguments | ((...ownArguments: OwnArguments) => DependencyArguments)
    >
    readonly onlyWhen?: (...ownArguments: OwnArguments) => boolean
  }
) => Dependency<OwnArguments>

/**
 * What every task has, whatever the types of its arguments and result: the runner's view of a task it loaded from a
 * file. The fields are those of the declaration (`DeclarationFields`), with every default filled in.
 */
export interface AnyTask {
  readonly [TASK_BRAND]: true
  /** The file it is declared in, as a file URL: its identity, and how a worker finds it again. */
  readonly fileUrl: string
  /** The name it is exported under, which is its file's name without the extension (P4). */
  readonly name: string
  readonly description: string
  /** Whether it has a parser of its own; without one it takes no command-line arguments. */
  readonly acceptsArguments: boolean
  readonly runsBefore: () => readonly AnyTask[]
  readonly runsAfter: () => readonly AnyTask[]
  readonly runsAfterEvenOnFailure: () => readonly AnyTask[]
  readonly readsWholeRepository: boolean
  /** The states it reads, each with its judgement of a reported change when it gave one. */
  readonly readsState: readonly StateReading[]
  readonly changesState: readonly AnyState[]
  readonly isDestructive: boolean
  readonly listensToStopSignal: boolean
  readonly isSafeToKill: boolean
  readonly metadata: unknown
  /** Calls `use` with the task as its full type, so that its arguments and result can be handled with their types. */
  withTypes<T>(use: <A extends TaskArguments, R extends TaskResult>(task: Task<A, R>) => T): T
}

/**
 * A task as `defineTask` returns it: its function's arguments are `Arguments`, its result is `Result`, and its
 * `metadata` is `Metadata`. A task file exports one, and other task files import it to name it as a dependency.
 */
export interface Task<
  Arguments extends TaskArguments,
  Result extends TaskResult,
  Metadata = unknown,
> extends AnyTask {
  readonly parser: TaskParser<Arguments>
  readonly run: (...taskArguments: Arguments) => Promise<Result>
  readonly dependsOn: () => readonly Dependency<Arguments>[]
  /** The globs of the files it reads beyond its imports, given its arguments. */
  readonly inputFilesFor: (...taskArguments: Arguments) => readonly string[]
  /** The globs of the files it writes, given its arguments. */
  readonly outputFilesFor: (...taskArguments: Arguments) => readonly string[]
  readonly metadata: Metadata
}

/** What a task declares besides its parser and its function. */
interface DeclarationFields<Arguments extends TaskArguments, Metadata> {
  /** One line saying what the task does, shown in its help, in `--list` and in the plan. */
  readonly description: string
  /**
   * The tasks that must have passed before this one starts (design 5.1). A list runs each with no arguments:
   * `[build, test]`. A function is given `dependency`, with which it can also name a task with arguments made from this
   * task's own, and a condition:
   *
   *   (dependency) => [
   *     build,
   *     dependency(migrate, { taskArguments: (version) => [version, {}], onlyWhen: (version) => version !== 'dev' }),
   *   ]
   */
  readonly dependsOn?:
    | readonly AnyTask[]
    | ((dependency: DependencyMaker<Arguments>) => readonly (AnyTask | Dependency<Arguments>)[])
  /**
   * A hook: this task runs before every invocation (the task with its arguments) of the tasks listed in the run. When
   * the run has no invocation of one, one with no arguments is added.
   */
  readonly runsBefore?: TaskList
  /**
   * A hook: this task runs after the tasks listed have passed. When the run has no invocation of one, one with no
   * arguments is added.
   */
  readonly runsAfter?: TaskList
  /**
   * A hook for cleaning up: this task runs after the tasks listed have ended, whether they passed or failed, and also
   * when the run is being stopped. When the run has no invocation of one, one with no arguments is added.
   */
  readonly runsAfterEvenOnFailure?: TaskList
  /**
   * The files the task reads beyond its own imports, as globs relative to the root (the folder given with `--root`, by
   * default where the command runs): a list, or a function of the task's arguments giving the list, its parameters
   * typed as `run`'s. Their contents are part of the task's input hash, a hash of everything its result depends on:
   * when one of them changes, the task runs again.
   */
  readonly inputFiles?: FileGlobs<Arguments>
  /**
   * The files the task makes, as globs relative to the root: a list, or a function of the task's arguments giving the
   * list. The runner records their hashes after a pass, and runs the task again when one of them has been changed or
   * deleted since; a task that reads one of them runs after this one.
   */
  readonly outputFiles?: FileGlobs<Arguments>
  /**
   * The task reads every file of the repository (a linter, a formatter's check, a search for unused code). Its input
   * hash then covers the working tree as git sees it: the commit checked out, and every file that differs from it or is
   * not tracked. Files git ignores are not covered: list those that matter in `inputFiles`. Default: false.
   */
  readonly readsWholeRepository?: boolean
  /**
   * The states (./defineState.ts) that the task's result depends on: a state alone, or with a judgement of the changes
   * reported to it (`whenChanged(state, isRelevant)`). Every task of the run that changes one of them runs before this
   * one.
   */
  readonly readsState?: readonly StateReadDeclaration[]
  /**
   * The states the task changes. Inside its function it may say what it did with `reportStateChange(state, change)`; a
   * report of a state not listed here ends the run.
   */
  readonly changesState?: readonly AnyState[]
  /**
   * The task destroys something, so it runs only when it is named on the command line, never because another task
   * depends on it. Default: false.
   */
  readonly isDestructive?: boolean
  /**
   * The task looks at `taskStopSignal()` and ends itself soon after it is aborted. When the run is stopped (a failure,
   * Ctrl+C), the task is then given the signal. Default: false.
   */
  readonly listensToStopSignal?: boolean
  /**
   * Ending the task at once, wherever it is, leaves nothing broken: no half-written file, no change half made. When the
   * run is stopped, the task may then be ended. Default: false.
   */
  readonly isSafeToKill?: boolean
  /** Anything a repository's own runner wants to know of the task; the runner's `readMetadata` reads and checks it. */
  readonly metadata?: Metadata
}

/** The type of the arguments that a parser gives. */
export type ArgumentsOfParser<P> = P extends TaskParser<infer Arguments extends TaskArguments> ? Arguments : never

/**
 * The declaration of a task that takes command-line arguments: its parser, and `run`, whose parameters are what the
 * parser gives. The arguments' type is taken from the parser alone (`ArgumentsOfParser<P>` is no place the compiler
 * infers from), so a `run` with other parameters is an error at `run`, never a change of what the parser is taken to
 * give.
 */
export interface TaskDeclaration<
  P extends TaskParser<TaskArguments>,
  Result extends TaskResult,
  Metadata,
> extends DeclarationFields<ArgumentsOfParser<P>, Metadata> {
  readonly parser: P
  readonly run: (...taskArguments: ArgumentsOfParser<P>) => Result | Promise<Result>
}

/** The declaration of a task that takes no command-line arguments. */
export interface NoArgumentsDeclaration<Result extends TaskResult, Metadata> extends DeclarationFields<
  [],
  Metadata
> {
  readonly parser?: undefined
  readonly run: () => Result | Promise<Result>
}

/**
 * Declares a task. `url` is the declaring file's `import.meta.url`; the export must be named as the file (P4). `run`
 * imports the function inside it, so a declaration loads fast and a run loads only the code it runs.
 */
export function defineTask<Result extends TaskResult, Metadata = undefined>(
  url: string,
  declaration: NoArgumentsDeclaration<Result, Metadata>
): Task<[], Result, Metadata | undefined>
export function defineTask<P extends TaskParser<TaskArguments>, Result extends TaskResult, Metadata = undefined>(
  url: string,
  declaration: TaskDeclaration<P, Result, Metadata>
): Task<ArgumentsOfParser<P>, Result, Metadata | undefined>
// The implementation sees a declaration with command-line arguments by its parser's own arguments (`Arguments`), which
// is what `ArgumentsOfParser<P>` names for the callers
export function defineTask<Arguments extends TaskArguments, Result extends TaskResult, Metadata>(
  url: string,
  declaration: DeclarationWithArguments<Arguments, Result, Metadata> | NoArgumentsDeclaration<Result, Metadata>
): Task<Arguments, Result, Metadata | undefined> | Task<[], Result, Metadata | undefined> {
  if (declaration.parser === undefined) {
    return buildTask(url, noArgumentsParser, declaration, false)
  }
  return buildTask(url, declaration.parser, declaration, true)
}

/** A declaration with command-line arguments, by its arguments' type. */
interface DeclarationWithArguments<
  Arguments extends TaskArguments,
  Result extends TaskResult,
  Metadata,
> extends DeclarationFields<Arguments, Metadata> {
  readonly parser: TaskParser<Arguments>
  readonly run: (...taskArguments: Arguments) => Result | Promise<Result>
}

/** The name a task declared in `url` has: its file's name without the extension. */
export function taskNameOfFile(url: string): string {
  const file = url.startsWith('file:') ? decodeURIComponent(new URL(url).pathname) : url
  return path.basename(file).replace(/\.[cm]?[jt]sx?$/, '')
}

function buildTask<Arguments extends TaskArguments, Result extends TaskResult, Metadata>(
  url: string,
  parser: TaskParser<Arguments>,
  declaration: DeclarationFields<Arguments, Metadata> & {
    readonly run: (...taskArguments: Arguments) => Result | Promise<Result>
  },
  acceptsArguments: boolean
): Task<Arguments, Result, Metadata | undefined> {
  const resolveTaskList = (list: TaskList | undefined) => () =>
    typeof list === 'function' ? list() : (list ?? [])
  const resolveFileList =
    (list: FileGlobs<Arguments> | undefined) =>
    (...taskArguments: Arguments): readonly string[] =>
      typeof list === 'function' ? list(...taskArguments) : (list ?? [])
  const run = declaration.run
  const task: Task<Arguments, Result, Metadata | undefined> = {
    [TASK_BRAND]: true,
    fileUrl: url,
    name: taskNameOfFile(url),
    description: declaration.description,
    acceptsArguments,
    parser,
    run: async (...taskArguments) => run(...taskArguments),
    dependsOn: () => {
      const { dependsOn: declaredDependencies } = declaration
      if (declaredDependencies === undefined) {
        return []
      }
      const dependencyList =
        typeof declaredDependencies === 'function' ? declaredDependencies(makeDependency) : declaredDependencies
      return dependencyList.map(
        (taskOrDependency): Dependency<Arguments> =>
          'invocationFor' in taskOrDependency
            ? taskOrDependency
            : { task: taskOrDependency, invocationFor: undefined, onlyWhen: undefined }
      )
    },
    inputFilesFor: resolveFileList(declaration.inputFiles),
    outputFilesFor: resolveFileList(declaration.outputFiles),
    runsBefore: resolveTaskList(declaration.runsBefore),
    runsAfter: resolveTaskList(declaration.runsAfter),
    runsAfterEvenOnFailure: resolveTaskList(declaration.runsAfterEvenOnFailure),
    readsWholeRepository: declaration.readsWholeRepository ?? false,
    readsState: toStateReadings(declaration.readsState ?? []),
    changesState: declaration.changesState ?? [],
    isDestructive: declaration.isDestructive ?? false,
    listensToStopSignal: declaration.listensToStopSignal ?? false,
    isSafeToKill: declaration.isSafeToKill ?? false,
    metadata: declaration.metadata,
    withTypes: (use) => use(task),
  }
  return task
}

/** The `DependencyMaker` that `dependsOn` is given: it makes a dependency with arguments, a condition, or both. */
function makeDependency<
  OwnArguments extends TaskArguments,
  DependencyArguments extends TaskArguments,
  DependencyResult extends TaskResult,
>(
  task: Task<DependencyArguments, DependencyResult>,
  dependencyOptions: {
    readonly taskArguments?: DependencyArguments | ((...ownArguments: OwnArguments) => DependencyArguments)
    readonly onlyWhen?: (...ownArguments: OwnArguments) => boolean
  }
): Dependency<OwnArguments> {
  const { taskArguments } = dependencyOptions
  const invocationFor =
    taskArguments === undefined
      ? undefined
      : (...ownArguments: OwnArguments): TypedInvocation<DependencyResult> => {
          const dependencyArguments =
            typeof taskArguments === 'function' ? taskArguments(...ownArguments) : taskArguments
          return bindArguments(task, dependencyArguments)
        }
  return { task, invocationFor, onlyWhen: dependencyOptions.onlyWhen }
}

/** Binds a task to its arguments: the typed invocation, which can be started and whose dependencies are bound too. */
export function bindArguments<Arguments extends TaskArguments, Result extends TaskResult>(
  task: Task<Arguments, Result>,
  taskArguments: Arguments
): TypedInvocation<Result> {
  return {
    task,
    taskArguments,
    run: () => task.run(...taskArguments),
    dependencies: () =>
      task.dependsOn().map((dependency) => {
        const { invocationFor, onlyWhen } = dependency
        return {
          task: dependency.task,
          typedInvocation: invocationFor ? invocationFor(...taskArguments) : undefined,
          onlyWhen: onlyWhen ? () => onlyWhen(...taskArguments) : undefined,
        }
      }),
    inputFiles: task.inputFilesFor(...taskArguments),
    outputFiles: task.outputFilesFor(...taskArguments),
  }
}

/**
 * Binds a task to the arguments its parser makes of `commandLineArguments`; or gives the parser's errors, or that help
 * was asked.
 */
export function bindCommandLineArguments(
  task: AnyTask,
  commandLineArguments: readonly string[]
):
  | { readonly taskArguments: TaskArguments; readonly typedInvocation: TypedInvocation<TaskResult> }
  | Exclude<ParseOutcome<TaskArguments>, { readonly taskArguments: TaskArguments }> {
  return task.withTypes((typed) => {
    const outcome = typed.parser.parse(commandLineArguments)
    if ('taskArguments' in outcome) {
      return { taskArguments: outcome.taskArguments, typedInvocation: bindArguments(typed, outcome.taskArguments) }
    }
    return outcome
  })
}

/** Whether `value` is a task (of any copy of this module). */
export function isTask(value: unknown): value is AnyTask {
  return (
    typeof value === 'object' &&
    value !== null &&
    Object.getOwnPropertyDescriptor(value, TASK_BRAND)?.value === true
  )
}
