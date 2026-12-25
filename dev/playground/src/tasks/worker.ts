import type { PlainData } from './plainData'
import type { Task } from './task'
import type { TaskArguments } from './plainData'
import type { TaskResult } from './plainData'
import { findNonPlainValue } from './plainData'
/**
 * A worker's entry (design 6.1): it loads one task by its file URL and export, runs it with the arguments it was given
 * as data, and posts back its result as data, or what it threw. The stop signal and `reportStateChange` reach the parent
 * through messages. Loaded by ./workers.ts; it runs nothing when imported elsewhere.
 */
import { isMainThread } from 'node:worker_threads'
import { isTask } from './task'
import { isTaskArguments } from './plainData'
import { parentPort } from 'node:worker_threads'
import { runAsTask } from './runningTask'
import { workerData } from 'node:worker_threads'

/** What the runner gives a worker when it starts it: which task to run, and with what arguments. */
export interface WorkerTaskRequest {
  readonly taskFileUrl: string
  readonly taskName: string
  readonly taskArguments: TaskArguments
}

/**
 * What a worker posts to the runner: the task's result, what the task threw (the error's name, message and stack), or
 * a change the task reports of a state.
 */
export type WorkerToRunnerMessage =
  | { readonly messageType: 'result'; readonly result: TaskResult }
  | {
      readonly messageType: 'thrown'
      readonly errorName: string
      readonly errorMessage: string
      readonly errorStack?: string
    }
  | { readonly messageType: 'stateChange'; readonly stateName: string; readonly reportedChange: PlainData }

/** What the runner posts to a worker: that its task is asked to stop. */
export type RunnerToWorkerMessage = { readonly messageType: 'stop' }

/**
 * The arguments that came across, as the task's own. The parent made them as this task's arguments (from its parser, or
 * checked by the compiler against its parameters where a dependency gave them) and checked that they are plain data,
 * which a structured clone gives back exactly as it was. This is the one place where the compiler takes that for
 * granted; what can be checked here is that they are still a list of plain data.
 */
function areArgumentsOfTask<A extends TaskArguments, R extends TaskResult>(
  _task: Task<A, R>,
  taskArguments: TaskArguments
): taskArguments is A {
  return isTaskArguments(taskArguments)
}

async function main(taskRequest: WorkerTaskRequest, port: NonNullable<typeof parentPort>): Promise<void> {
  const stopController = new AbortController()
  port.on('message', (message: unknown) => {
    if (typeof message === 'object' && message !== null && Reflect.get(message, 'messageType') === 'stop') {
      stopController.abort()
    }
  })
  try {
    const taskModule: unknown = await import(taskRequest.taskFileUrl)
    const exported: unknown =
      typeof taskModule === 'object' && taskModule !== null
        ? Reflect.get(taskModule, taskRequest.taskName)
        : undefined
    if (!isTask(exported)) {
      throw new Error(`${taskRequest.taskFileUrl} has no task exported as ${taskRequest.taskName}`)
    }
    const result = await runAsTask(
      {
        stopSignal: stopController.signal,
        reportStateChange: (stateName, reportedChange) =>
          port.postMessage({
            messageType: 'stateChange',
            stateName,
            reportedChange,
          } satisfies WorkerToRunnerMessage),
      },
      () =>
        exported.withTypes(async (task): Promise<TaskResult> => {
          if (!areArgumentsOfTask(task, taskRequest.taskArguments)) {
            throw new Error('its arguments did not come across as plain data')
          }
          return task.run(...taskRequest.taskArguments)
        })
    )
    const problem = findNonPlainValue(result, 'its result')
    if (problem) {
      throw new Error(`${problem}: a result comes back from a worker as plain data`)
    }
    await waitForOutputToFlush()
    port.postMessage({ messageType: 'result', result } satisfies WorkerToRunnerMessage)
  } catch (error) {
    const thrownMessage: WorkerToRunnerMessage =
      error instanceof Error
        ? {
            messageType: 'thrown',
            errorName: error.name,
            errorMessage: error.message,
            ...(error.stack ? { errorStack: error.stack } : {}),
          }
        : { messageType: 'thrown', errorName: 'Error', errorMessage: String(error) }
    await waitForOutputToFlush()
    port.postMessage(thrownMessage)
  } finally {
    port.removeAllListeners('message')
  }
}

/**
 * Resolves once what the task wrote to its streams has gone to the runner, which ends the worker when it has the
 * result.
 */
async function waitForOutputToFlush(): Promise<void> {
  await Promise.all(
    [process.stdout, process.stderr].map((stream) => new Promise<void>((done) => stream.write('', () => done())))
  )
}

/** The task request the runner sent, read from the worker's data. */
function parseWorkerTaskRequest(data: unknown): WorkerTaskRequest | undefined {
  if (typeof data !== 'object' || data === null) {
    return undefined
  }
  const taskFileUrl: unknown = Reflect.get(data, 'taskFileUrl')
  const taskName: unknown = Reflect.get(data, 'taskName')
  const taskArguments: unknown = Reflect.get(data, 'taskArguments')
  if (typeof taskFileUrl !== 'string' || typeof taskName !== 'string' || !isTaskArguments(taskArguments)) {
    return undefined
  }
  return { taskFileUrl, taskName, taskArguments }
}

const taskRequest = isMainThread ? undefined : parseWorkerTaskRequest(workerData)
if (taskRequest && parentPort) {
  await main(taskRequest, parentPort)
}
