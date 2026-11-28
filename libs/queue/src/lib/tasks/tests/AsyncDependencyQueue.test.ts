import { AsyncDependencyQueue } from '../../../../tools/tasks/queue'
import type { TaskDefinitions } from '../../../../tools/tasks/queue'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { setTimeout } from 'timers/promises'
import { vi } from 'vitest'

function getSpies() {
  return { spy1: vi.fn(), spy2: vi.fn(), spy3: vi.fn(), spy4: vi.fn() }
}

describe('AsyncDependencyQueue', () => {
  type TaskNames = 'task1' | 'task2' | 'task3' | 'task4'
  type SmallTaskNames = Exclude<TaskNames, 'task3' | 'task4'>

  it('should run tasks in the correct order based on dependencies', async () => {
    const { spy1, spy2, spy3, spy4 } = getSpies()
    const tasks: TaskDefinitions<TaskNames> = {
      task1: { dependencies: [], run: spy1 },
      task2: { dependencies: ['task1'], run: spy2 },
      task3: { dependencies: ['task2'], run: spy3 },
      task4: { dependencies: ['task3'], run: spy4 },
    }

    const dependencyQueue = new AsyncDependencyQueue({ concurrency: 1, taskDefinitions: tasks })

    await dependencyQueue.run()

    expect(spy1).toHaveBeenCalledOnce()
    expect(spy2).toHaveBeenCalledOnce()
    expect(spy3).toHaveBeenCalledOnce()
    expect(spy4).toHaveBeenCalledOnce()

    expect(spy1.mock.invocationCallOrder[0]).toBeLessThan(spy2.mock.invocationCallOrder[0])
    expect(spy2.mock.invocationCallOrder[0]).toBeLessThan(spy3.mock.invocationCallOrder[0])
    expect(spy3.mock.invocationCallOrder[0]).toBeLessThan(spy4.mock.invocationCallOrder[0])
  })

  it('should handle tasks with no dependencies', async () => {
    const { spy1, spy2 } = getSpies()
    const tasks: TaskDefinitions<SmallTaskNames> = {
      task1: { dependencies: [], run: spy1 },
      task2: { dependencies: [], run: spy2 },
    }

    const dependencyQueue = new AsyncDependencyQueue({ concurrency: 1, taskDefinitions: tasks })

    await dependencyQueue.run()

    expect(spy1).toHaveBeenCalledOnce()
    expect(spy2).toHaveBeenCalledOnce()
  })

  it('should handle circular dependencies gracefully', async () => {
    const { spy1, spy2 } = getSpies()
    const tasks: TaskDefinitions<SmallTaskNames> = {
      task1: { dependencies: ['task2'], run: spy1 },
      task2: { dependencies: ['task1'], run: spy2 },
    }

    const dependencyQueue = new AsyncDependencyQueue({ concurrency: 1, taskDefinitions: tasks })

    await expect(dependencyQueue.run()).rejects.toThrow()
  })

  it('should adhere to the concurrency limit', { retry: 3 }, async () => {
    const tasks: TaskDefinitions<TaskNames> = {
      task1: {
        dependencies: [],
        run: vi.fn(async () => {
          return await setTimeout(10)
        }),
      },
      task2: {
        dependencies: ['task1'],
        run: vi.fn(async () => {
          return await setTimeout(10)
        }),
        priority: 1,
      },
      task3: {
        dependencies: ['task2'],
        run: vi.fn(async () => {
          return await setTimeout(10)
        }),
      },
      task4: {
        dependencies: ['task1'],
        run: vi.fn(async () => {
          return await setTimeout(10)
        }),
      },
    }

    const dependencyQueue = new AsyncDependencyQueue({ concurrency: 1, taskDefinitions: tasks })

    const runPromise = dependencyQueue.run()
    await flushPromises()
    expect(tasks.task1.run).toHaveBeenCalledOnce()
    expect(tasks.task2.run).not.toHaveBeenCalled()
    expect(tasks.task3.run).not.toHaveBeenCalled()
    expect(tasks.task4.run).not.toHaveBeenCalled()

    await setTimeout(10)
    await flushPromises()
    expect(tasks.task2.run).toHaveBeenCalledOnce()
    expect(tasks.task3.run).not.toHaveBeenCalled()
    expect(tasks.task4.run).not.toHaveBeenCalled()

    await setTimeout(10)
    await flushPromises()
    expect(tasks.task3.run).not.toHaveBeenCalled()
    expect(tasks.task4.run).toHaveBeenCalledOnce()

    await setTimeout(10)
    await flushPromises()
    expect(tasks.task3.run).toHaveBeenCalledOnce()

    await runPromise
  })

  it('should handle tasks with the same dependencies', async () => {
    const { spy1, spy2, spy3, spy4 } = getSpies()
    const tasks: TaskDefinitions<TaskNames> = {
      task1: { dependencies: [], run: spy1 },
      task2: { dependencies: ['task1'], run: spy2 },
      task3: { dependencies: ['task1'], run: spy3 },
      task4: { dependencies: ['task1'], run: spy4 },
    }

    const dependencyQueue = new AsyncDependencyQueue({ concurrency: 1, taskDefinitions: tasks })

    await dependencyQueue.run()

    expect(spy1).toHaveBeenCalledOnce()
    expect(spy2).toHaveBeenCalledOnce()
    expect(spy3).toHaveBeenCalledOnce()
    expect(spy4).toHaveBeenCalledOnce()
  })

  it('should handle tasks with dependencies that have already been completed', async () => {
    const { spy1, spy2 } = getSpies()
    const tasks: TaskDefinitions<SmallTaskNames> = {
      task1: { dependencies: [], run: spy1 },
      task2: { dependencies: ['task1'], run: spy2 },
    }

    const dependencyQueue = new AsyncDependencyQueue({ concurrency: 1, taskDefinitions: tasks })

    await dependencyQueue.run()

    expect(spy1).toHaveBeenCalledOnce()
    expect(spy2).toHaveBeenCalledOnce()
  })

  it('should handle tasks with dependency chains', async () => {
    const { spy1, spy2, spy3, spy4 } = getSpies()
    const tasks: TaskDefinitions<TaskNames> = {
      task1: { dependencies: [], run: spy1 },
      task2: { dependencies: ['task1'], run: spy2 },
      task3: { dependencies: ['task2'], run: spy3 },
      task4: { dependencies: ['task3'], run: spy4 },
    }

    const dependencyQueue = new AsyncDependencyQueue({ concurrency: 1, taskDefinitions: tasks })

    await dependencyQueue.run()

    expect(spy1).toHaveBeenCalledOnce()
    expect(spy2).toHaveBeenCalledOnce()
    expect(spy3).toHaveBeenCalledOnce()
    expect(spy4).toHaveBeenCalledOnce()
    expect(spy1.mock.invocationCallOrder[0]).toBeLessThan(spy2.mock.invocationCallOrder[0])
    expect(spy2.mock.invocationCallOrder[0]).toBeLessThan(spy3.mock.invocationCallOrder[0])
    expect(spy3.mock.invocationCallOrder[0]).toBeLessThan(spy4.mock.invocationCallOrder[0])
  })

  it('should handle tasks with dependency chains with concurrency', async () => {
    const { spy1, spy2, spy3, spy4 } = getSpies()
    const tasks: TaskDefinitions<TaskNames> = {
      task1: { dependencies: [], run: spy1 },
      task2: { dependencies: ['task1'], run: spy2 },
      task3: { dependencies: ['task2'], run: spy3 },
      task4: { dependencies: ['task3'], run: spy4 },
    }

    const dependencyQueue = new AsyncDependencyQueue({ concurrency: 2, taskDefinitions: tasks })

    await dependencyQueue.run()
    expect(spy1).toHaveBeenCalledOnce()
    expect(spy2).toHaveBeenCalledOnce()
    expect(spy3).toHaveBeenCalledOnce()
    expect(spy4).toHaveBeenCalledOnce()
    expect(spy1.mock.invocationCallOrder[0]).toBeLessThan(spy2.mock.invocationCallOrder[0])
    expect(spy2.mock.invocationCallOrder[0]).toBeLessThan(spy3.mock.invocationCallOrder[0])
    expect(spy3.mock.invocationCallOrder[0]).toBeLessThan(spy4.mock.invocationCallOrder[0])
  })

  it('should complete tasks in the correct order when a priority is set', async () => {
    const { spy1, spy2, spy3, spy4 } = getSpies()

    const tasks: TaskDefinitions<TaskNames> = {
      task1: { priority: 0, dependencies: [], run: spy1 },
      task2: { priority: 1, dependencies: [], run: spy2 },
      task3: { priority: 2, dependencies: [], run: spy3 },
      task4: { priority: 3, dependencies: [], run: spy4 },
    }

    const dependencyQueue = new AsyncDependencyQueue({ concurrency: 1, taskDefinitions: tasks })

    await dependencyQueue.run()

    expect(spy1).toHaveBeenCalledOnce()
    expect(spy2).toHaveBeenCalledOnce()
    expect(spy3).toHaveBeenCalledOnce()
    expect(spy4).toHaveBeenCalledOnce()
    expect(spy4.mock.invocationCallOrder[0]).toBeLessThan(spy3.mock.invocationCallOrder[0])
    expect(spy3.mock.invocationCallOrder[0]).toBeLessThan(spy2.mock.invocationCallOrder[0])
    expect(spy2.mock.invocationCallOrder[0]).toBeLessThan(spy1.mock.invocationCallOrder[0])
  })

  it('should handle tasks with dependencies that have already been completed with priority', async () => {
    const { spy1, spy2 } = getSpies()
    const tasks: TaskDefinitions<SmallTaskNames> = {
      task1: { priority: 0, dependencies: [], run: spy1 },
      task2: { priority: 1, dependencies: ['task1'], run: spy2 },
    }

    const dependencyQueue = new AsyncDependencyQueue({ concurrency: 1, taskDefinitions: tasks })

    await dependencyQueue.run()

    expect(spy1).toHaveBeenCalledOnce()
    expect(spy2).toHaveBeenCalledOnce()
    expect(spy1.mock.invocationCallOrder[0]).toBeLessThan(spy2.mock.invocationCallOrder[0])
  })

  it('should handle tasks with dependencies that have already been completed with priority and concurrency', async () => {
    const { spy1, spy2, spy3, spy4 } = getSpies()

    const tasks: TaskDefinitions<TaskNames> = {
      task1: { priority: 0, dependencies: [], run: spy1 },
      task2: { priority: 1, dependencies: ['task1'], run: spy2 },
      task3: { priority: 2, dependencies: ['task2', 'task1'], run: spy3 },
      task4: { priority: 3, dependencies: [], run: spy4 },
    }

    const dependencyQueue = new AsyncDependencyQueue({ concurrency: 2, taskDefinitions: tasks })

    await dependencyQueue.run()

    expect(spy1).toHaveBeenCalledOnce()
    expect(spy2).toHaveBeenCalledOnce()
    expect(spy3).toHaveBeenCalledOnce()
    expect(spy4).toHaveBeenCalledOnce()

    expect(spy1.mock.invocationCallOrder[0]).toBeLessThan(spy2.mock.invocationCallOrder[0])
    expect(spy2.mock.invocationCallOrder[0]).toBeLessThan(spy3.mock.invocationCallOrder[0])
    expect(spy4.mock.invocationCallOrder[0]).toBeLessThan(spy2.mock.invocationCallOrder[0])
  })

  it('should throw when task definitions are empty', async () => {
    const tasks: TaskDefinitions<never> = {}
    const dependencyQueue = new AsyncDependencyQueue({ concurrency: 1, taskDefinitions: tasks })
    await expect(dependencyQueue.run()).rejects.toThrow('The task definitions contain a cycle or are empty')
  })
})

function flushPromises() {
  return new Promise(setImmediate)
}

/** The task runner's additions (tools/tasks/): states, failure as a result, the limit, stopping, invalidate(). */
describe('AsyncDependencyQueue, as the task runner grows it', () => {
  const later = (ms: number, value?: unknown) => async () => {
    await setTimeout(ms)
    return value
  }
  const fails = async () => {
    throw new Error('boom')
  }
  const failsLater = async () => {
    await setTimeout(5)
    throw new Error('boom')
  }

  it('reports a failed task as a result, and what depends on it as not run', async () => {
    const tasks: TaskDefinitions<'a' | 'b' | 'c'> = {
      a: { dependencies: [], run: fails },
      b: { dependencies: ['a'], run: vi.fn() },
      c: { dependencies: ['b'], run: vi.fn() },
    }
    const report = await new AsyncDependencyQueue({ concurrency: 1, taskDefinitions: tasks }).run()
    expect(report.taskReports.get('a')?.state).toBe('failed')
    expect(report.taskReports.get('b')).toMatchObject({ state: 'not run', reason: 'a failed' })
    expect(report.taskReports.get('c')).toMatchObject({ state: 'not run', reason: 'b was not run' })
    expect(tasks.b.run).not.toHaveBeenCalled()
  })

  it('gives back what a task returned', async () => {
    const tasks: TaskDefinitions<'a'> = { a: { dependencies: [], run: async () => ({ made: 3 }) } }
    const report = await new AsyncDependencyQueue({ concurrency: 1, taskDefinitions: tasks }).run()
    expect(report.taskReports.get('a')).toMatchObject({ state: 'passed', result: { made: 3 } })
  })

  it('refuses a dependency that is not a task, when it is made', () => {
    const tasks = { a: { dependencies: ['nope'], run: vi.fn() } }
    expect(() => new AsyncDependencyQueue<string>({ concurrency: 1, taskDefinitions: tasks })).toThrow(
      'a depends on nope, which is not a task of this queue'
    )
  })

  it('names the cycle it refuses, what a task is ordered after counted', async () => {
    const tasks: TaskDefinitions<'a' | 'b' | 'c'> = {
      a: { dependencies: ['c'], run: vi.fn() },
      b: { dependencies: ['a'], run: vi.fn() },
      c: { dependencies: [], runsAfterEndOf: ['b'], run: vi.fn() },
    }
    await expect(new AsyncDependencyQueue({ concurrency: 1, taskDefinitions: tasks }).run()).rejects.toThrow(
      'Circular dependencies detected in task definitions: a -> c -> b -> a'
    )
  })

  it('starts nothing new after a failure, awaits what runs, and runs cleanup', async () => {
    const tasks: TaskDefinitions<'slow' | 'bad' | 'next' | 'clean'> = {
      slow: { dependencies: [], run: vi.fn(later(30, 'slow')) },
      bad: { dependencies: [], run: fails },
      next: { dependencies: [], run: vi.fn() },
      clean: { dependencies: [], runsAfterEndOf: ['bad', 'next'], runsEvenAfterFailure: true, run: vi.fn() },
    }
    const report = await new AsyncDependencyQueue({ concurrency: 2, taskDefinitions: tasks }).run()
    expect(report.taskReports.get('slow')?.state).toBe('passed')
    expect(report.taskReports.get('bad')?.state).toBe('failed')
    expect(report.taskReports.get('next')).toMatchObject({
      state: 'not run',
      reason: 'the run stopped: bad failed',
    })
    expect(report.taskReports.get('clean')?.state).toBe('passed')
    expect(tasks.next.run).not.toHaveBeenCalled()
  })

  // The README's example (tools/tasks/README.md, "The queue alone"): a server for end-to-end tests, stopped however
  // they end
  describe('a server for end-to-end tests', () => {
    type Step = 'install' | 'build' | 'startServer' | 'endToEndTests' | 'stopServer'
    const steps = (testsPass: boolean): TaskDefinitions<Step> => ({
      install: { dependencies: [], run: vi.fn() },
      build: { dependencies: ['install'], run: vi.fn() },
      startServer: { dependencies: ['build'], run: vi.fn() },
      endToEndTests: {
        dependencies: ['startServer'],
        run: async () => {
          if (!testsPass) throw new Error('2 tests failed')
          return 'all passed'
        },
      },
      stopServer: {
        dependencies: [],
        runsAfterEndOf: ['endToEndTests'],
        runsEvenAfterFailure: true,
        run: vi.fn(),
      },
    })
    const states = (report: { taskReports: ReadonlyMap<Step, { state: string }> }) =>
      Object.fromEntries([...report.taskReports].map(([name, taskReport]) => [name, taskReport.state]))

    it('runs them in order and stops the server when the tests pass', async () => {
      const tasks = steps(true)
      const report = await new AsyncDependencyQueue({ concurrency: 2, taskDefinitions: tasks }).run()
      expect(states(report)).toEqual({
        install: 'passed',
        build: 'passed',
        startServer: 'passed',
        endToEndTests: 'passed',
        stopServer: 'passed',
      })
      expect(report.taskReports.get('endToEndTests')?.result).toBe('all passed')
      expect(report.fatalReason).toBeUndefined()
    })

    it('still stops the server when the tests fail', async () => {
      const tasks = steps(false)
      const report = await new AsyncDependencyQueue({ concurrency: 2, taskDefinitions: tasks }).run()
      expect(states(report)).toEqual({
        install: 'passed',
        build: 'passed',
        startServer: 'passed',
        endToEndTests: 'failed',
        stopServer: 'passed',
      })
      expect(String(report.taskReports.get('endToEndTests')?.thrownError)).toBe('Error: 2 tests failed')
      expect(tasks.stopServer.run).toHaveBeenCalledOnce()
    })
  })

  it('goes on with what does not need the failed one when asked to keep going', async () => {
    const tasks: TaskDefinitions<'bad' | 'needsBad' | 'other' | 'afterBad'> = {
      bad: { dependencies: [], run: fails },
      needsBad: { dependencies: ['bad'], run: vi.fn() },
      other: { dependencies: [], run: vi.fn() },
      afterBad: { dependencies: [], runsAfterEndOf: ['bad'], run: vi.fn() },
    }
    const report = await new AsyncDependencyQueue({
      concurrency: 1,
      taskDefinitions: tasks,
      keepGoing: true,
    }).run()
    expect(report.taskReports.get('needsBad')?.state).toBe('not run')
    expect(report.taskReports.get('other')?.state).toBe('passed')
    expect(report.taskReports.get('afterBad')?.state).toBe('passed')
  })

  it('never runs more at once than its limit', async () => {
    let now = 0
    let most = 0
    const counted = async () => {
      now++
      most = Math.max(most, now)
      await setTimeout(5)
      now--
    }
    const tasks: TaskDefinitions<'a' | 'b' | 'c' | 'd' | 'e' | 'f'> = {
      a: { dependencies: [], run: counted },
      b: { dependencies: [], run: counted },
      c: { dependencies: [], run: counted },
      d: { dependencies: [], run: counted },
      e: { dependencies: [], run: counted },
      f: { dependencies: [], run: counted },
    }
    await new AsyncDependencyQueue({ concurrency: 3, taskDefinitions: tasks }).run()
    expect(most).toBe(3)
  })

  it('skips a task its decision says no to, and runs what depends on it', async () => {
    const tasks: TaskDefinitions<'a' | 'b'> = {
      a: { dependencies: [], decideAtTurn: () => ({ skipReason: 'same key' }), run: vi.fn() },
      b: { dependencies: ['a'], run: vi.fn() },
    }
    const report = await new AsyncDependencyQueue({ concurrency: 1, taskDefinitions: tasks }).run()
    expect(report.taskReports.get('a')).toMatchObject({ state: 'skipped', reason: 'same key' })
    expect(report.taskReports.get('b')?.state).toBe('passed')
    expect(tasks.a.run).not.toHaveBeenCalled()
  })

  it('invalidate() sets a task and what waits on it back, each once, and they run again', async () => {
    const order: string[] = []
    const told: string[][] = []
    const holder: { queue?: AsyncDependencyQueue<'a' | 'b' | 'c'> } = {}
    const tasks: TaskDefinitions<'a' | 'b' | 'c'> = {
      a: { dependencies: [], decideAtTurn: () => ({ skipReason: 'same key' }), run: async () => order.push('a') },
      b: { dependencies: ['a'], run: async () => order.push('b') },
      c: {
        dependencies: ['b'],
        run: async () => {
          order.push('c')
          if (order.filter((one) => one === 'c').length === 1)
            holder.queue?.invalidate('a', 'c changed what a made')
        },
      },
    }
    const queue = new AsyncDependencyQueue({
      concurrency: 1,
      taskDefinitions: tasks,
      onInvalidate: (names) => told.push([...names]),
    })
    holder.queue = queue
    const report = await queue.run()
    // a was skipped by its decision; invalidated, it runs whatever its decision says
    expect(order).toEqual(['b', 'c', 'a', 'b', 'c'])
    expect(told).toEqual([['a', 'b', 'c']])
    expect(report.taskReports.get('a')).toMatchObject({ state: 'passed', rerunCount: 1 })
    expect(report.fatalReason).toBeUndefined()
  })

  it('ends the run when one task would be invalidated a second time (P7)', async () => {
    const holder: { queue?: AsyncDependencyQueue<'a' | 'b'> } = {}
    const tasks: TaskDefinitions<'a' | 'b'> = {
      a: { dependencies: [], run: vi.fn() },
      b: { dependencies: ['a'], run: async () => holder.queue?.invalidate('a', 'b undoes a') },
    }
    const queue = new AsyncDependencyQueue({ concurrency: 1, taskDefinitions: tasks })
    holder.queue = queue
    const report = await queue.run()
    expect(report.fatalReason).toBe(
      'a would be invalidated a second time in this run: b undoes a; then b undoes a. The tasks that invalidate it undo each other'
    )
    expect(tasks.a.run).toHaveBeenCalledTimes(2)
  })

  it('lets a task that may only be waited for end, and runs it again when it was invalidated while it ran', async () => {
    const holder: { queue?: AsyncDependencyQueue<'long' | 'other'> } = {}
    let runs = 0
    const tasks: TaskDefinitions<'long' | 'other'> = {
      long: {
        dependencies: [],
        run: async (control) => {
          runs++
          await setTimeout(20)
          return control.stopSignal.aborted
        },
      },
      other: {
        dependencies: [],
        run: async () => {
          if (runs === 1) holder.queue?.invalidate('long', 'other changed its input')
        },
      },
    }
    const queue = new AsyncDependencyQueue({ concurrency: 2, taskDefinitions: tasks })
    holder.queue = queue
    const report = await queue.run()
    expect(runs).toBe(2)
    expect(report.taskReports.get('long')).toMatchObject({ state: 'passed', result: false, rerunCount: 1 })
  })

  it('asks a task that stops on a signal to stop, and ends one that may be killed at once', async () => {
    const tasks: TaskDefinitions<'asked' | 'killed' | 'bad'> = {
      asked: {
        dependencies: [],
        stopMode: 'signal',
        run: (control) =>
          new Promise((_resolve, reject) =>
            control.stopSignal.addEventListener('abort', () => reject(new Error('asked')))
          ),
      },
      killed: {
        dependencies: [],
        stopMode: 'kill',
        run: (control) =>
          new Promise((_resolve, reject) =>
            control.killSignal.addEventListener('abort', () => reject(new Error('killed')))
          ),
      },
      bad: { dependencies: [], run: failsLater },
    }
    const report = await new AsyncDependencyQueue({ concurrency: 3, taskDefinitions: tasks }).run()
    expect(report.taskReports.get('asked')?.state).toBe('stopped')
    expect(report.taskReports.get('killed')?.state).toBe('stopped')
    expect(report.fatalReason).toBeUndefined()
  })

  it('asks a task with signalAndWait to stop, and waits for it past the grace period, never ending it', async () => {
    let wasKilled = false
    const tasks: TaskDefinitions<'closing' | 'bad'> = {
      closing: {
        dependencies: [],
        stopMode: 'signalAndWait',
        run: (control) =>
          new Promise((resolve) => {
            control.killSignal.addEventListener('abort', () => {
              wasKilled = true
            })
            control.stopSignal.addEventListener('abort', () => void setTimeout(200).then(() => resolve('closed')))
          }),
      },
      bad: { dependencies: [], run: failsLater },
    }
    const report = await new AsyncDependencyQueue({
      concurrency: 2,
      taskDefinitions: tasks,
      stopGracePeriodMs: 20,
      killGracePeriodMs: 20,
    }).run()
    expect(report.taskReports.get('closing')).toMatchObject({ state: 'passed', result: 'closed' })
    expect(wasKilled).toBe(false)
    expect(report.fatalReason).toBeUndefined()
  })

  it('ends the run when a task that was ended does not stop (P7)', async () => {
    const tasks: TaskDefinitions<'stuck' | 'bad'> = {
      stuck: { dependencies: [], stopMode: 'kill', run: () => new Promise(() => {}) },
      bad: { dependencies: [], run: failsLater },
    }
    const report = await new AsyncDependencyQueue({
      concurrency: 2,
      taskDefinitions: tasks,
      killGracePeriodMs: 10,
    }).run()
    expect(report.taskReports.get('stuck')).toMatchObject({
      state: 'stopped',
      reason: 'it was ended and did not stop',
    })
    expect(report.fatalReason).toBe('stuck does not stop')
  })

  it('stops when asked from outside: what waits is not run', async () => {
    const tasks: TaskDefinitions<'a' | 'b'> = {
      a: { dependencies: [], run: later(10) },
      b: { dependencies: ['a'], run: vi.fn() },
    }
    const queue = new AsyncDependencyQueue({ concurrency: 1, taskDefinitions: tasks })
    const running = queue.run()
    queue.stop('Ctrl+C')
    const report = await running
    expect(report.taskReports.get('a')?.state).toBe('passed')
    expect(report.taskReports.get('b')).toMatchObject({ state: 'not run', reason: 'the run stopped: Ctrl+C' })
  })

  it('ends the run, and leaves no unhandled rejection, when what it tells throws', async () => {
    const tasks: TaskDefinitions<'a' | 'b'> = {
      a: { dependencies: [], run: vi.fn() },
      b: { dependencies: ['a'], run: vi.fn() },
    }
    const report = await new AsyncDependencyQueue({
      concurrency: 1,
      taskDefinitions: tasks,
      onStateChange: (name, state) => {
        if (name === 'a' && state.state === 'passed') throw new Error('the record cannot be written')
      },
    }).run()
    expect(report.taskReports.get('a')?.state).toBe('passed')
    expect(report.taskReports.get('b')?.state).toBe('not run')
    expect(report.fatalReason).toBe('telling of a (passed) threw: the record cannot be written')
    expect(tasks.b.run).not.toHaveBeenCalled()
  })

  it('tells every change of state, and keeps the dependents for lookup', async () => {
    const seen: string[] = []
    const tasks: TaskDefinitions<'a' | 'b'> = {
      a: { dependencies: [], run: vi.fn() },
      b: { dependencies: ['a'], run: vi.fn() },
    }
    const queue = new AsyncDependencyQueue({
      concurrency: 1,
      taskDefinitions: tasks,
      onStateChange: (name, report) => seen.push(`${name} ${report.state}`),
    })
    expect(queue.dependentsOf('a')).toEqual(['b'])
    await queue.run()
    expect(seen).toEqual(['a running', 'a passed', 'b running', 'b passed'])
  })
})
