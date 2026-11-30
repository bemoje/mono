import type { Executor } from './execute'
import type { RunnerToWorkerMessage } from './worker'
import type { TaskResult } from './plainData'
/**
 * The executor that runs each invocation in a worker thread of its own (design 6.1): named by its file and export,
 * given its arguments as data, its result back as data. A worker gets the parent's environment and, of its `execArgv`,
 * only the flags that load modules (`moduleFlags`: so a run started with `node --import tsx` loads TypeScript task
 * files in its workers too, and a flag a worker refuses, such as `--max-old-space-size`, does not break every worker).
 * A task that throws, or ends its process, ends only its own worker, which is ended once it has given its result.
 * Stopping (design 6.4): asked through a message, ended with `terminate()`.
 */
import { Worker } from 'node:worker_threads'
import type { WorkerTaskRequest } from './worker'
import type { WorkerToRunnerMessage } from './worker'
import { isPlainData } from './plainData'

export interface WorkerOptions {
  /** The flags a worker's Node starts with, whole. Default: this process's that load modules (`moduleFlags`). */
  readonly execArgv?: readonly string[]
}

/** The flags that load modules, each with its value as the next word (`--import tsx`) or after `=` (`--import=tsx`). */
const MODULE_LOADING_FLAGS_WITH_VALUE = [
  '--import',
  '--require',
  '-r',
  '--loader',
  '--experimental-loader',
  '--conditions',
  '-C',
] as const

/**
 * The flags without a value that change how modules are found or loaded, each also accepted in its `--no-` form. Each
 * was tried in a worker of Node 24 (2026-11-27, pull request 115): a worker accepts it.
 */
const MODULE_LOADING_SWITCHES = [
  '--enable-source-maps',
  '--experimental-strip-types',
  '--experimental-transform-types',
  '--experimental-require-module',
  '--experimental-detect-module',
  '--experimental-vm-modules',
  '--experimental-wasm-modules',
  '--experimental-import-meta-resolve',
  '--preserve-symlinks',
] as const

/** Whether `flag` is one of `MODULE_LOADING_SWITCHES`, as it is or in its `--no-` form. */
const isModuleLoadingSwitch = (flag: string) =>
  MODULE_LOADING_SWITCHES.some((switchFlag) => flag === switchFlag || flag === `--no-${switchFlag.slice(2)}`)

/**
 * Of a process's Node flags (`process.execArgv`), those that load modules, in their order, each with its value: what a
 * worker needs to load the same task files. Every other flag is dropped: Node refuses a V8 flag or one that affects the
 * whole process in a worker (`--max-old-space-size`, `--title`: the `execArgv` of `new Worker`), and one that changes
 * how an entry is read (`--input-type`) or opens a debugger (`--inspect`) is not the worker's to have.
 */
export function moduleLoadingFlags(execArgv: readonly string[]): string[] {
  const keptFlags: string[] = []
  for (let index = 0; index < execArgv.length; index++) {
    const flag = execArgv[index]!
    if (isModuleLoadingSwitch(flag)) {
      keptFlags.push(flag)
    } else if (MODULE_LOADING_FLAGS_WITH_VALUE.some((flagWithValue) => flag.startsWith(`${flagWithValue}=`))) {
      keptFlags.push(flag)
    } else if (MODULE_LOADING_FLAGS_WITH_VALUE.includes(flag as never) && index + 1 < execArgv.length) {
      keptFlags.push(flag, execArgv[++index]!)
    }
  }
  return keptFlags
}

/** What a task threw in its worker, as an error here. */
export class ErrorThrownInWorker extends Error {
  constructor(name: string, message: string, stack: string | undefined) {
    super(message)
    this.name = name
    if (stack) {
      this.stack = stack
    }
  }
}

/** A worker's message, read and checked; undefined when it is none of the runner's. */
function parseWorkerMessage(raw: unknown): WorkerToRunnerMessage | undefined {
  if (typeof raw !== 'object' || raw === null) {
    return undefined
  }
  const messageType: unknown = Reflect.get(raw, 'messageType')
  if (messageType === 'result') {
    const result: unknown = Reflect.get(raw, 'result')
    return isPlainData(result) ? { messageType, result } : undefined
  }
  if (messageType === 'stateChange') {
    const stateName: unknown = Reflect.get(raw, 'stateName')
    const reportedChange: unknown = Reflect.get(raw, 'reportedChange')
    return typeof stateName === 'string' && isPlainData(reportedChange)
      ? { messageType, stateName, reportedChange }
      : undefined
  }
  if (messageType === 'thrown') {
    const errorName: unknown = Reflect.get(raw, 'errorName')
    const errorMessage: unknown = Reflect.get(raw, 'errorMessage')
    const errorStack: unknown = Reflect.get(raw, 'errorStack')
    if (typeof errorName !== 'string' || typeof errorMessage !== 'string') {
      return undefined
    }
    return { messageType, errorName, errorMessage, ...(typeof errorStack === 'string' ? { errorStack } : {}) }
  }
  return undefined
}

/** Makes the executor that runs every invocation in a worker thread of its own: the runner's default. */
export function workerExecutor(options: WorkerOptions = {}): Executor {
  const workerEntryFile = new URL('./worker.ts', import.meta.url)
  return {
    execute: (invocation, control, context) =>
      new Promise<TaskResult>((resolve, reject) => {
        const taskRequest: WorkerTaskRequest = {
          taskFileUrl: invocation.task.fileUrl,
          taskName: invocation.task.name,
          taskArguments: invocation.taskArguments,
        }
        const worker = new Worker(workerEntryFile, {
          workerData: taskRequest,
          execArgv: [...(options.execArgv ?? moduleLoadingFlags(process.execArgv))],
          env: process.env,
        })
        let isSettled = false
        const settle = (outcome: () => void) => {
          if (isSettled) {
            return
          }
          isSettled = true
          control.stopSignal.removeEventListener('abort', askToStop)
          control.killSignal.removeEventListener('abort', killWorker)
          outcome()
        }
        const askToStop = () => worker.postMessage({ messageType: 'stop' } satisfies RunnerToWorkerMessage)
        const killWorker = () => {
          void worker.terminate()
          settle(() => reject(new Error('it was ended (it is safe to kill)')))
        }
        control.stopSignal.addEventListener('abort', askToStop)
        control.killSignal.addEventListener('abort', killWorker)
        worker.on('message', (raw: unknown) => {
          const message = parseWorkerMessage(raw)
          if (!message) {
            settle(() => reject(new Error('its worker sent a message that is not one of the runner')))
          } else if (message.messageType === 'stateChange') {
            context.reportStateChange(message.stateName, message.reportedChange)
          } else if (message.messageType === 'result') {
            settle(() => resolve(message.result))
          } else {
            settle(() =>
              reject(new ErrorThrownInWorker(message.errorName, message.errorMessage, message.errorStack))
            )
          }
          // Its work is done and its output flushed (./worker.ts); a loader it was started with may keep it alive
          if (message?.messageType !== 'stateChange') {
            void worker.terminate()
          }
        })
        worker.on('error', (error) => settle(() => reject(error)))
        worker.on('exit', (code) =>
          settle(() => reject(new Error(`it ended its worker (exit code ${code}) before giving a result`)))
        )
      }),
  }
}
