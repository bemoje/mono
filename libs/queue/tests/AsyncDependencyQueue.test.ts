import { AsyncDependencyQueue } from '../src/AsyncDependencyQueue'
import type { TaskDefinitions } from '../src/types/TaskDefinitions'
import type { TaskMap } from '../src/types/TaskMap'
import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { setTimeout } from 'timers/promises'
import { vi } from 'vitest'

function getSpies() {
  return { spy1: vi.fn(), spy2: vi.fn(), spy3: vi.fn(), spy4: vi.fn() }
}

// The tests of version 1, as they were, with the names version 1 had (TaskMap): what they ask still holds.
describe(AsyncDependencyQueue.name, () => {
  type TaskNames = 'task1' | 'task2' | 'task3' | 'task4'
  type SmallTaskNames = Exclude<TaskNames, 'task3' | 'task4'>

  it('should run tasks in the correct order based on dependencies', async () => {
    const { spy1, spy2, spy3, spy4 } = getSpies()
    const tasks: TaskMap<TaskNames> = {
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
    const tasks: TaskMap<SmallTaskNames> = {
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
    const tasks: TaskMap<SmallTaskNames> = {
      task1: { dependencies: ['task2'], run: spy1 },
      task2: { dependencies: ['task1'], run: spy2 },
    }

    const dependencyQueue = new AsyncDependencyQueue({ concurrency: 1, taskDefinitions: tasks })

    await expect(dependencyQueue.run()).rejects.toThrow()
  })

  it('should adhere to the concurrency limit', async () => {
    const ends = {
      task1: Promise.withResolvers<void>(),
      task2: Promise.withResolvers<void>(),
      task3: Promise.withResolvers<void>(),
      task4: Promise.withResolvers<void>(),
    }
    const tasks: TaskMap<TaskNames> = {
      task1: {
        dependencies: [],
        run: vi.fn(() => {
          return ends.task1.promise
        }),
      },
      task2: {
        dependencies: ['task1'],
        run: vi.fn(() => {
          return ends.task2.promise
        }),
        priority: 1,
      },
      task3: {
        dependencies: ['task2'],
        run: vi.fn(() => {
          return ends.task3.promise
        }),
      },
      task4: {
        dependencies: ['task1'],
        run: vi.fn(() => {
          return ends.task4.promise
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

    ends.task1.resolve()
    await flushPromises()
    expect(tasks.task2.run).toHaveBeenCalledOnce()
    expect(tasks.task3.run).not.toHaveBeenCalled()
    expect(tasks.task4.run).not.toHaveBeenCalled()

    ends.task2.resolve()
    await flushPromises()
    expect(tasks.task3.run).not.toHaveBeenCalled()
    expect(tasks.task4.run).toHaveBeenCalledOnce()

    ends.task4.resolve()
    await flushPromises()
    expect(tasks.task3.run).toHaveBeenCalledOnce()

    ends.task3.resolve()
    await runPromise
  })

  it('should handle tasks with the same dependencies', async () => {
    const { spy1, spy2, spy3, spy4 } = getSpies()
    const tasks: TaskMap<TaskNames> = {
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
    const tasks: TaskMap<SmallTaskNames> = {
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
    const tasks: TaskMap<TaskNames> = {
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
    const tasks: TaskMap<TaskNames> = {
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

    const tasks: TaskMap<TaskNames> = {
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
    const tasks: TaskMap<SmallTaskNames> = {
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

    const tasks: TaskMap<TaskNames> = {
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
    const tasks = {} as TaskMap<never>
    const dependencyQueue = new AsyncDependencyQueue({ concurrency: 1, taskDefinitions: tasks })
    await expect(dependencyQueue.run()).rejects.toThrow('The task definitions contain a cycle or are empty')
  })
})

function flushPromises() {
  return new Promise(setImmediate)
}

/** What version 2 added: states, failure as a result, its own limit, stopping, invalidate(). */
describe('AsyncDependencyQueue, what version 2 added', () => {
  const later = (ms: number, value?: unknown) => {
    return async () => {
      await setTimeout(ms)
      return value
    }
  }
  const fails = async () => {
    throw new Error('boom')
  }
  const failsLater = async () => {
    await setTimeout(5)
    throw new Error('boom')
  }

  afterEach(() => {
    vi.useRealTimers()
  })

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
    const tasks: TaskDefinitions<'a'> = {
      a: {
        dependencies: [],
        run: async () => {
          return { made: 3 }
        },
      },
    }
    const report = await new AsyncDependencyQueue({ concurrency: 1, taskDefinitions: tasks }).run()
    expect(report.taskReports.get('a')).toMatchObject({ state: 'passed', result: { made: 3 } })
  })

  it('refuses a dependency that is not a task, when it is made', () => {
    const tasks = { a: { dependencies: ['nope'], run: vi.fn() } }
    expect(() => {
      return new AsyncDependencyQueue<string>({ concurrency: 1, taskDefinitions: tasks })
    }).toThrow('a depends on nope, which is not a task of this queue')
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

  // The README's example: a server for end-to-end tests, stopped however they end
  describe('a server for end-to-end tests', () => {
    type Step = 'install' | 'build' | 'startServer' | 'endToEndTests' | 'stopServer'
    const steps = (testsPass: boolean): TaskDefinitions<Step> => {
      return {
        install: { dependencies: [], run: vi.fn() },
        build: { dependencies: ['install'], run: vi.fn() },
        startServer: { dependencies: ['build'], run: vi.fn() },
        endToEndTests: {
          dependencies: ['startServer'],
          run: async () => {
            if (!testsPass) {
              throw new Error('2 tests failed')
            }
            return 'all passed'
          },
        },
        stopServer: {
          dependencies: [],
          runsAfterEndOf: ['endToEndTests'],
          runsEvenAfterFailure: true,
          run: vi.fn(),
        },
      }
    }
    const states = (report: { taskReports: ReadonlyMap<Step, { state: string }> }) => {
      return Object.fromEntries(
        [...report.taskReports].map(([name, taskReport]) => {
          return [name, taskReport.state]
        })
      )
    }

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
      a: {
        dependencies: [],
        decideAtTurn: () => {
          return { skipReason: 'same key' }
        },
        run: vi.fn(),
      },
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
      a: {
        dependencies: [],
        decideAtTurn: () => {
          return { skipReason: 'same key' }
        },
        run: async () => {
          return order.push('a')
        },
      },
      b: {
        dependencies: ['a'],
        run: async () => {
          return order.push('b')
        },
      },
      c: {
        dependencies: ['b'],
        run: async () => {
          order.push('c')
          if (
            order.filter((one) => {
              return one === 'c'
            }).length === 1
          ) {
            holder.queue?.invalidate('a', 'c changed what a made')
          }
        },
      },
    }
    const queue = new AsyncDependencyQueue({
      concurrency: 1,
      taskDefinitions: tasks,
      onInvalidate: (names) => {
        return told.push([...names])
      },
    })
    holder.queue = queue
    const report = await queue.run()
    // a was skipped by its decision; invalidated, it runs whatever its decision says
    expect(order).toEqual(['b', 'c', 'a', 'b', 'c'])
    expect(told).toEqual([['a', 'b', 'c']])
    expect(report.taskReports.get('a')).toMatchObject({ state: 'passed', rerunCount: 1 })
    expect(report.fatalReason).toBeUndefined()
  })

  it('invalidate() names a task that waits on two of the invalidated ones once', async () => {
    const order: string[] = []
    const told: string[][] = []
    const holder: { queue?: AsyncDependencyQueue<'a' | 'b' | 'c' | 'd'> } = {}
    // A diamond: b and c wait on a, and d waits on both
    const tasks: TaskDefinitions<'a' | 'b' | 'c' | 'd'> = {
      a: {
        dependencies: [],
        run: async () => {
          return order.push('a')
        },
      },
      b: {
        dependencies: ['a'],
        run: async () => {
          return order.push('b')
        },
      },
      c: {
        dependencies: ['a'],
        run: async () => {
          return order.push('c')
        },
      },
      d: {
        dependencies: ['b', 'c'],
        run: async () => {
          order.push('d')
          if (
            order.filter((one) => {
              return one === 'd'
            }).length === 1
          ) {
            holder.queue?.invalidate('a', 'd changed what a made')
          }
        },
      },
    }
    const queue = new AsyncDependencyQueue({
      concurrency: 1,
      taskDefinitions: tasks,
      onInvalidate: (names) => {
        return told.push([...names])
      },
    })
    holder.queue = queue
    const report = await queue.run()
    expect(told).toEqual([['a', 'b', 'c', 'd']])
    expect(order).toEqual(['a', 'b', 'c', 'd', 'a', 'b', 'c', 'd'])
    expect(report.taskReports.get('d')).toMatchObject({ state: 'passed', rerunCount: 1 })
    expect(report.fatalReason).toBeUndefined()
  })

  it('ends the run when one task would be invalidated a second time', async () => {
    const holder: { queue?: AsyncDependencyQueue<'a' | 'b'> } = {}
    const tasks: TaskDefinitions<'a' | 'b'> = {
      a: { dependencies: [], run: vi.fn() },
      b: {
        dependencies: ['a'],
        run: async () => {
          return holder.queue?.invalidate('a', 'b undoes a')
        },
      },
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
          if (runs === 1) {
            holder.queue?.invalidate('long', 'other changed its input')
          }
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
        run: (control) => {
          return new Promise((_resolve, reject) => {
            return control.stopSignal.addEventListener('abort', () => {
              return reject(new Error('asked'))
            })
          })
        },
      },
      killed: {
        dependencies: [],
        stopMode: 'kill',
        run: (control) => {
          return new Promise((_resolve, reject) => {
            return control.killSignal.addEventListener('abort', () => {
              return reject(new Error('killed'))
            })
          })
        },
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
        run: (control) => {
          return new Promise((resolve) => {
            control.killSignal.addEventListener('abort', () => {
              wasKilled = true
            })
            control.stopSignal.addEventListener('abort', () => {
              return void globalThis.setTimeout(resolve, 200, 'closed')
            })
          })
        },
      },
      bad: { dependencies: [], run: fails },
    }
    vi.useFakeTimers()
    const running = new AsyncDependencyQueue({
      concurrency: 2,
      taskDefinitions: tasks,
      stopGracePeriodMs: 20,
      killGracePeriodMs: 20,
    }).run()
    await vi.runAllTimersAsync()
    const report = await running
    expect(report.taskReports.get('closing')).toMatchObject({ state: 'passed', result: 'closed' })
    expect(wasKilled).toBe(false)
    expect(report.fatalReason).toBeUndefined()
  })

  it('ends the run when a task that was ended does not stop', async () => {
    const tasks: TaskDefinitions<'stuck' | 'bad'> = {
      stuck: {
        dependencies: [],
        stopMode: 'kill',
        run: () => {
          return new Promise(() => {})
        },
      },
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
        if (name === 'a' && state.state === 'passed') {
          throw new Error('the record cannot be written')
        }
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
      onStateChange: (name, report) => {
        return seen.push(`${name} ${report.state}`)
      },
    })
    expect(queue.dependentsOf('a')).toEqual(['b'])
    await queue.run()
    expect(seen).toEqual(['a running', 'a passed', 'b running', 'b passed'])
  })

  it('refuses a concurrency that is not a number, and counts one below 1 as 1', async () => {
    const tasks: TaskDefinitions<'a' | 'b'> = {
      a: { dependencies: [], run: later(5) },
      b: { dependencies: [], run: later(5) },
    }
    expect(() => {
      return new AsyncDependencyQueue({ concurrency: Number.NaN, taskDefinitions: tasks })
    }).toThrow(new TypeError('Expected `concurrency` to be a number, got `NaN`'))
    const seen: string[] = []
    await new AsyncDependencyQueue({
      concurrency: 0,
      taskDefinitions: tasks,
      onStateChange: (name, report) => {
        return seen.push(`${name} ${report.state}`)
      },
    }).run()
    expect(seen).toEqual(['a running', 'b ready', 'a passed', 'b running', 'b passed'])
  })

  it('runs once: a second run is refused', async () => {
    const tasks: TaskDefinitions<'a'> = { a: { dependencies: [], run: vi.fn() } }
    const queue = new AsyncDependencyQueue({ concurrency: 1, taskDefinitions: tasks })
    await queue.run()
    await expect(queue.run()).rejects.toThrow('This queue has run already')
    expect(tasks.a.run).toHaveBeenCalledOnce()
  })

  it('gives the report of one task so far, and refuses a name that is not a task', async () => {
    const tasks: TaskDefinitions<'a' | 'b'> = {
      a: { dependencies: [], run: later(10, 'made') },
      b: { dependencies: ['a'], run: vi.fn() },
    }
    const queue = new AsyncDependencyQueue<string>({ concurrency: 1, taskDefinitions: tasks })
    expect(queue.reportOf('a')).toEqual({ state: 'waiting', rerunCount: 0 })
    const running = queue.run()
    expect(queue.reportOf('a').state).toBe('running')
    expect(queue.reportOf('b').state).toBe('waiting')
    await running
    expect(queue.reportOf('a')).toMatchObject({ state: 'passed', result: 'made' })
    expect(() => {
      return queue.reportOf('nope')
    }).toThrow('nope is not a task of this queue')
  })

  it('shows a task in its messages by the name it is given for that', async () => {
    const tasks: TaskDefinitions<'a' | 'b'> = {
      a: { dependencies: [], run: fails },
      b: { dependencies: ['a'], run: vi.fn() },
    }
    const report = await new AsyncDependencyQueue({
      concurrency: 1,
      taskDefinitions: tasks,
      displayNameOf: (name) => {
        return `the task ${name}`
      },
    }).run()
    expect(report.taskReports.get('b')).toMatchObject({ state: 'not run', reason: 'the task a failed' })
  })

  it('runs a task its decision says yes to, with why as its reason when the decision gives one', async () => {
    const seen: string[] = []
    const tasks: TaskDefinitions<'a' | 'b'> = {
      a: {
        dependencies: [],
        decideAtTurn: () => {
          return { shouldRun: true, runReason: 'its key changed' }
        },
        run: vi.fn(),
      },
      b: {
        dependencies: ['a'],
        decideAtTurn: async () => {
          return { shouldRun: true }
        },
        run: vi.fn(),
      },
    }
    const report = await new AsyncDependencyQueue({
      concurrency: 1,
      taskDefinitions: tasks,
      onStateChange: (name, taskReport) => {
        return seen.push(`${name} ${taskReport.state} ${taskReport.reason}`)
      },
    }).run()
    expect(seen).toEqual([
      'a running its key changed',
      'a passed undefined',
      'b running undefined',
      'b passed undefined',
    ])
    expect(report.taskReports.get('a')?.state).toBe('passed')
    expect(tasks.b.run).toHaveBeenCalledOnce()
  })

  it('invalidate() before the run makes a task run whatever its decision says, and after the run does nothing', async () => {
    const told: string[][] = []
    const tasks: TaskDefinitions<'a' | 'b'> = {
      a: {
        dependencies: [],
        decideAtTurn: () => {
          return { skipReason: 'same key' }
        },
        run: vi.fn(),
      },
      b: {
        dependencies: [],
        decideAtTurn: () => {
          return { skipReason: 'same key' }
        },
        run: vi.fn(),
      },
    }
    const queue = new AsyncDependencyQueue({
      concurrency: 1,
      taskDefinitions: tasks,
      onInvalidate: (names) => {
        return told.push([...names])
      },
    })
    queue.invalidate('a', 'its input changed')
    const report = await queue.run()
    expect(report.taskReports.get('a')).toMatchObject({ state: 'passed', rerunCount: 0 })
    expect(report.taskReports.get('b')).toMatchObject({ state: 'skipped', reason: 'same key' })

    queue.invalidate('b', 'too late')
    expect(told).toEqual([['a']])
    expect(queue.reportOf('b').state).toBe('skipped')
    expect(tasks.b.run).not.toHaveBeenCalled()
  })

  it('runs a task again that was ended because it was invalidated while it ran', async () => {
    const holder: { queue?: AsyncDependencyQueue<'long' | 'other'> } = {}
    let runs = 0
    const tasks: TaskDefinitions<'long' | 'other'> = {
      long: {
        dependencies: [],
        stopMode: 'kill',
        run: (control) => {
          runs++
          return runs === 1
            ? new Promise((_resolve, reject) => {
                return control.killSignal.addEventListener('abort', () => {
                  return reject(new Error('killed'))
                })
              })
            : 'made again'
        },
      },
      other: {
        dependencies: [],
        run: async () => {
          return holder.queue?.invalidate('long', 'other changed its input')
        },
      },
    }
    const queue = new AsyncDependencyQueue({ concurrency: 2, taskDefinitions: tasks })
    holder.queue = queue
    const report = await queue.run()
    expect(runs).toBe(2)
    expect(report.taskReports.get('long')).toMatchObject({ state: 'passed', result: 'made again', rerunCount: 1 })
    expect(report.fatalReason).toBeUndefined()
  })

  it('leaves a task that ends after the run gave up on it as it was reported', async () => {
    const late = Promise.withResolvers<string>()
    const tasks: TaskDefinitions<'late' | 'bad'> = {
      late: {
        dependencies: [],
        stopMode: 'kill',
        run: () => {
          return late.promise
        },
      },
      bad: { dependencies: [], run: failsLater },
    }
    const queue = new AsyncDependencyQueue({ concurrency: 2, taskDefinitions: tasks, killGracePeriodMs: 10 })
    const report = await queue.run()
    expect(report.taskReports.get('late')?.state).toBe('stopped')
    expect(report.fatalReason).toBe('late does not stop')
    late.resolve('too late')
    await flushPromises()
    expect(queue.reportOf('late')).toMatchObject({ state: 'stopped', reason: 'it was ended and did not stop' })
  })

  it('gives up once on a task that was ended twice and does not stop, and leaves no timer', async () => {
    const tasks: TaskDefinitions<'stuck'> = {
      stuck: {
        dependencies: [],
        stopMode: 'kill',
        run: () => {
          return new Promise(() => {})
        },
      },
    }
    const seen: string[] = []
    const queue = new AsyncDependencyQueue({
      concurrency: 1,
      taskDefinitions: tasks,
      killGracePeriodMs: 10,
      onStateChange: (name, report) => {
        return seen.push(`${name} ${report.state}`)
      },
    })
    vi.useFakeTimers()
    const running = queue.run()
    // Ended twice, 5 ms apart: the run gives up after 10 ms, before the time of the second is up
    queue.invalidate('stuck', 'its input changed')
    await vi.advanceTimersByTimeAsync(5)
    queue.stop('Ctrl+C')
    await vi.advanceTimersByTimeAsync(5)
    const report = await running
    expect(vi.getTimerCount()).toBe(0)
    expect(seen).toEqual(['stuck running', 'stuck stopped'])
    expect(report.fatalReason).toBe('stuck does not stop')
  })

  it('leaves no timer when it gives up on a task that was asked to stop twice', async () => {
    const tasks: TaskDefinitions<'stuck'> = {
      stuck: {
        dependencies: [],
        stopMode: 'signal',
        run: () => {
          return new Promise(() => {})
        },
      },
    }
    const seen: string[] = []
    const queue = new AsyncDependencyQueue({
      concurrency: 1,
      taskDefinitions: tasks,
      stopGracePeriodMs: 100,
      killGracePeriodMs: 10,
      onStateChange: (name, report) => {
        return seen.push(`${name} ${report.state}`)
      },
    })
    vi.useFakeTimers()
    const running = queue.run()
    // Asked to stop now: its time is up after 100 ms, it is ended, and after 10 ms more the run gives up on it
    queue.invalidate('stuck', 'its input changed')
    await vi.advanceTimersByTimeAsync(60)
    // Asked again: this time would be up after 160 ms, and the run gives up after 110 ms
    queue.stop('Ctrl+C')
    await vi.advanceTimersByTimeAsync(50)
    const report = await running
    expect(vi.getTimerCount()).toBe(0)
    expect(report.taskReports.get('stuck')).toMatchObject({
      state: 'stopped',
      reason: 'it was ended and did not stop',
    })
    expect(seen).toEqual(['stuck running', 'stuck stopped'])
    expect(report.fatalReason).toBe('stuck does not stop')
  })

  it('leaves no timer when a task that was asked to stop does', async () => {
    const tasks: TaskDefinitions<'asked'> = {
      asked: {
        dependencies: [],
        stopMode: 'signal',
        run: (control) => {
          return new Promise((_resolve, reject) => {
            return control.stopSignal.addEventListener('abort', () => {
              return reject(new Error('asked'))
            })
          })
        },
      },
    }
    vi.useFakeTimers()
    const queue = new AsyncDependencyQueue({ concurrency: 1, taskDefinitions: tasks })
    const running = queue.run()
    queue.stop('Ctrl+C')
    const report = await running
    expect(report.taskReports.get('asked')?.state).toBe('stopped')
    expect(vi.getTimerCount()).toBe(0)
  })

  it('says what was thrown when what it tells throws something that is not an error', async () => {
    const tasks: TaskDefinitions<'a'> = { a: { dependencies: [], run: vi.fn() } }
    const notAnError: unknown = 'the disk is full'
    const report = await new AsyncDependencyQueue({
      concurrency: 1,
      taskDefinitions: tasks,
      onStateChange: (_name, state) => {
        if (state.state === 'passed') {
          throw notAnError
        }
      },
    }).run()
    expect(report.fatalReason).toBe('telling of a (passed) threw: the disk is full')
  })

  it('says that the error is unknown when what it tells throws nothing that has a text', async () => {
    const tasks: TaskDefinitions<'a'> = { a: { dependencies: [], run: vi.fn() } }
    const nothing: unknown = undefined
    const report = await new AsyncDependencyQueue({
      concurrency: 1,
      taskDefinitions: tasks,
      onStateChange: () => {
        throw nothing
      },
    }).run()
    expect(report.fatalReason).toBe('telling of a (running) threw: Unknown error occurred.')
    expectTypeOf(report.fatalReason).toEqualTypeOf<string | undefined>()
  })

  describe('when what it tells calls the queue back', () => {
    it('starts nothing more in the same turn once it is stopped', async () => {
      const tasks: TaskDefinitions<'a' | 'b'> = {
        a: { dependencies: [], run: later(5) },
        b: { dependencies: [], run: vi.fn() },
      }
      const queue = new AsyncDependencyQueue({
        concurrency: 2,
        taskDefinitions: tasks,
        onStateChange: (name, state) => {
          if (name === 'a' && state.state === 'running') {
            queue.stop('enough')
          }
        },
      })
      const report = await queue.run()
      expect(tasks.b.run).not.toHaveBeenCalled()
      expect(report.taskReports.get('a')?.state).toBe('passed')
      expect(report.taskReports.get('b')).toMatchObject({ state: 'not run', reason: 'the run stopped: enough' })
    })

    it('starts nothing more in the same turn once telling threw', async () => {
      const tasks: TaskDefinitions<'a' | 'b'> = {
        a: { dependencies: [], run: later(5) },
        b: { dependencies: [], run: vi.fn() },
      }
      const report = await new AsyncDependencyQueue({
        concurrency: 2,
        taskDefinitions: tasks,
        onStateChange: (name, state) => {
          if (name === 'a' && state.state === 'running') {
            throw new Error('the record cannot be written')
          }
        },
      }).run()
      expect(tasks.b.run).not.toHaveBeenCalled()
      expect(report.taskReports.get('b')?.state).toBe('not run')
      expect(report.fatalReason).toBe('telling of a (running) threw: the record cannot be written')
    })

    it('runs no task after the run has resolved, and reports none as not run that ran', async () => {
      const tasks: TaskDefinitions<'failing' | 'cleanup' | 'needsIt'> = {
        failing: { dependencies: [], run: failsLater },
        cleanup: { dependencies: [], runsAfterEndOf: ['failing'], run: vi.fn() },
        needsIt: { dependencies: ['failing'], run: vi.fn() },
      }
      const queue = new AsyncDependencyQueue({
        concurrency: 2,
        keepGoing: true,
        taskDefinitions: tasks,
        onStateChange: (name, state) => {
          if (name === 'needsIt' && state.state === 'not run') {
            queue.stop('needsIt could not run')
          }
        },
      })
      const report = await queue.run()
      await flushPromises()
      expect(tasks.cleanup.run).not.toHaveBeenCalled()
      expect(report.taskReports.get('cleanup')).toMatchObject({
        state: 'not run',
        reason: 'the run stopped: needsIt could not run',
      })
      expect(queue.reportOf('cleanup').state).toBe('not run')
    })

    it('does not start a task whose dependency was invalidated in the same turn', async () => {
      const events: string[] = []
      const logged = (name: string) => {
        return async () => {
          events.push(`${name} start`)
          await setTimeout(5)
          events.push(`${name} end`)
        }
      }
      const tasks: TaskDefinitions<'a' | 'd' | 'e'> = {
        a: { dependencies: [], run: logged('a') },
        d: { dependencies: ['a'], run: logged('d') },
        e: { dependencies: ['a'], run: logged('e') },
      }
      let isInvalidated = false
      const queue = new AsyncDependencyQueue({
        concurrency: 3,
        taskDefinitions: tasks,
        onStateChange: (name, state) => {
          if (name === 'd' && state.state === 'running' && !isInvalidated) {
            isInvalidated = true
            queue.invalidate('a', 'its input changed')
          }
        },
      })
      const report = await queue.run()
      expect(
        [...report.taskReports.values()].map((task) => {
          return task.state
        })
      ).toEqual(['passed', 'passed', 'passed'])
      expect(
        events.filter((event) => {
          return event === 'a end'
        })
      ).toHaveLength(2)
      expect(
        events.filter((event) => {
          return event === 'e start'
        })
      ).toHaveLength(1)
      expect(events.indexOf('e start')).toBeGreaterThan(events.lastIndexOf('a end'))
    })
  })
})
