import type { RunReport } from '../types/RunReport'
import type { Task } from '../types/Task'
import type { TaskContext } from '../types/TaskContext'
import type { TaskRunReport } from '../types/TaskRunReport'
import { afterEach } from 'vitest'
import assert from 'node:assert'
import { beforeEach } from 'vitest'
import { defineTask } from '../defineTask'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import os from 'node:os'
import { readTaskRecord } from '../readTaskRecord'
import { runTasks } from '../runTasks'
import { setTimeout as sleep } from 'node:timers/promises'
import upath from 'upath'
import { vi } from 'vitest'

/** What a task's run was given, without its signal and log. */
type Seen = Pick<TaskContext, 'files' | 'changedFiles' | 'removedFiles' | 'isEverything'>

const stateOf = (report: RunReport, name: string): TaskRunReport => {
  const found = report.tasks.find((task) => {
    return task.name === name
  })
  assert.ok(found, name)
  return found
}
const statesOf = (report: RunReport) => {
  return Object.fromEntries(
    report.tasks.map(({ name, state }) => {
      return [name, state]
    })
  )
}
const seenOf = ({ files, changedFiles, removedFiles, isEverything }: TaskContext): Seen => {
  return {
    files,
    changedFiles,
    removedFiles,
    isEverything,
  }
}
const fails = (message: string) => {
  return () => {
    throw new Error(message)
  }
}
/**
 * A point that one task reaches and another waits for. Tests order what tasks do with these, never with a time: on a
 * busy machine a sleep can end in any order.
 */
const handOff = () => {
  let reach!: () => void
  const reached = new Promise<void>((resolve) => {
    return (reach = resolve)
  })
  return { reach, reached }
}
/** Resolves when the signal is aborted. */
const abortOf = (signal: AbortSignal) => {
  return new Promise<void>((resolve) => {
    return signal.addEventListener(
      'abort',
      () => {
        return resolve()
      },
      { once: true }
    )
  })
}
/** A run that never ends by itself. */
const forever = () => {
  return new Promise<void>(() => {})
}

describe(runTasks.name, () => {
  let root: string
  let lines: string[]
  const write = (file: string, content = file) => {
    return fs.outputFileSync(upath.join(root, file), content)
  }
  const read = (file: string) => {
    return fs.readFileSync(upath.join(root, file), 'utf8')
  }
  const recordFile = () => {
    return upath.join(root, '.cache/tasks/record.json')
  }
  const run = (options: Omit<Parameters<typeof runTasks>[0], 'root'>) => {
    return runTasks({
      root,
      print: (line, stream) => {
        return lines.push(`${stream} ${line}`)
      },
      ...options,
    })
  }
  /** The lines without those the run prints when a task starts and ends. */
  const linesOfTasks = () => {
    return lines.filter((line) => {
      return !/ (started|(passed in|(failed|stopped) after) \S+ m?s)$/.test(line)
    })
  }

  beforeEach(() => {
    root = upath.normalize(fs.mkdtempSync(upath.join(os.tmpdir(), 'run-tasks-')))
    lines = []
    write('src/a.ts')
    write('src/b.ts')
  })
  afterEach(() => {
    vi.restoreAllMocks()
    fs.removeSync(root)
  })

  it('examples', async () => {
    const lint = defineTask({
      name: 'lint',
      inputFiles: ['src/**'],
      granularity: 'file',
      run({ files, log }) {
        log.log(`linted ${files.join(', ')}`)
      },
    })
    const gate = defineTask({ name: 'gate', dependsOn: [lint] })

    const first = await run({ tasks: [gate] })
    assert.strictEqual(first.isPassed, true)
    assert.deepStrictEqual(statesOf(first), { lint: 'passed', gate: 'passed' })
    assert.deepStrictEqual(linesOfTasks(), ['stdout [lint]: linted src/a.ts, src/b.ts'])

    // Nothing it reads changed: skipped. One file changed: it works on that one alone
    assert.strictEqual(stateOf(await run({ tasks: [gate] }), 'lint').reason, 'nothing it reads changed')
    write('src/b.ts', 'changed')
    await run({ tasks: [gate] })
    assert.strictEqual(linesOfTasks().at(-1), 'stdout [lint]: linted src/b.ts')
  })

  describe('a task at its turn', () => {
    it('should give its run the context of what it has to do', async () => {
      const contexts: TaskContext[] = []
      const lint = defineTask({
        name: 'lint',
        inputFiles: ['src/**'],
        granularity: 'file',
        run: (context) => {
          return void contexts.push(context)
        },
      })
      await run({ tasks: [lint], selection: ['src/a.ts'] })
      expect(contexts).toHaveLength(1)
      expect(contexts[0]).toMatchObject({
        files: ['src/a.ts'],
        changedFiles: ['src/a.ts'],
        removedFiles: [],
        isEverything: false,
        selection: ['src/a.ts'],
        root,
        isFix: false,
      })
      expect(contexts[0].stopSignal.aborted).toBe(false)
    })

    it('should give isFix to a fixable task in a run with fix on, and to no other', async () => {
      const isFixOf: Record<string, boolean> = {}
      const task = (name: string, fixable?: object) => {
        return defineTask({
          name,
          run: ({ isFix }) => {
            return void (isFixOf[name] = isFix)
          },
          ...(fixable ? { fixable } : {}),
        })
      }
      const tasks = [task('fixer', {}), task('other')]
      await run({ tasks, isFix: true })
      expect(isFixOf).toEqual({ fixer: true, other: false })
      await run({ tasks })
      expect(isFixOf).toEqual({ fixer: false, other: false })
    })

    it('should give isForced to the tasks of a forced run, in its first round only, and false to those of a run that is not', async () => {
      let forcedOf: Record<string, boolean[]> = {}
      let writes = 0
      const pair = () => {
        const record = (name: string) => {
          return ({ isForced }: TaskContext) => {
            return void (forcedOf[name] ??= []).push(isForced)
          }
        }
        const reader = defineTask({
          name: 'reader',
          inputFiles: ['src/a.ts'],
          outputFiles: ['src/b.ts'],
          run: record('reader'),
        })
        const writer = defineTask({
          name: 'writer',
          inputFiles: ['src/b.ts', 'src/c.ts'],
          outputFiles: ['src/a.ts'],
          run: (context) => {
            record('writer')(context)
            write('src/a.ts', `rewritten ${++writes}`)
          },
        })
        return [reader, writer]
      }
      const notForced = await run({ tasks: pair() })
      expect(notForced.reruns).toHaveLength(1)
      expect(forcedOf).toEqual({ reader: [false, false], writer: [false] })
      forcedOf = {}
      const forced = await run({ tasks: pair(), isForced: true })
      expect(forced.reruns).toHaveLength(1)
      expect(forcedOf).toEqual({ reader: [true, false], writer: [true] })
    })

    it('should decide from the files as they are at its turn, after what ran before it wrote them', async () => {
      const seen: Seen[] = []
      const lint = defineTask({
        name: 'lint',
        inputFiles: ['src/**'],
        granularity: 'file',
        run: (context) => {
          return void seen.push(seenOf(context))
        },
      })
      await run({ tasks: [lint] })
      const generate = defineTask({
        name: 'generate',
        outputFiles: ['src/a.ts'],
        run: () => {
          return write('src/a.ts', 'new')
        },
      })
      const report = await run({ tasks: [lint, generate] })
      expect(
        report.tasks.map(({ name }) => {
          return name
        })
      ).toEqual(['generate', 'lint'])
      expect(seen.at(-1)).toEqual({
        files: ['src/a.ts'],
        changedFiles: ['src/a.ts'],
        removedFiles: [],
        isEverything: false,
      })
    })

    it('should leave out of its files what the ignore list of the run names', async () => {
      const seen: Seen[] = []
      const lint = defineTask({
        name: 'lint',
        inputFiles: ['src/**'],
        granularity: 'file',
        run: (context) => {
          return void seen.push(seenOf(context))
        },
      })
      await run({ tasks: [lint], ignore: ['src/b.ts'] })
      expect(seen).toEqual([
        { files: ['src/a.ts'], changedFiles: ['src/a.ts'], removedFiles: [], isEverything: true },
      ])
    })

    it('should run everything when forced', async () => {
      const seen: Seen[] = []
      const lint = defineTask({
        name: 'lint',
        inputFiles: ['src/**'],
        granularity: 'file',
        run: (context) => {
          return void seen.push(seenOf(context))
        },
      })
      await run({ tasks: [lint] })
      const report = await run({ tasks: [lint], isForced: true })
      expect(stateOf(report, 'lint').state).toBe('passed')
      expect(seen.at(-1)).toMatchObject({ files: ['src/a.ts', 'src/b.ts'], isEverything: true })
    })

    it('should pass a group when what it depends on passed, and leave it no entry', async () => {
      const a = defineTask({ name: 'a', run() {} })
      const report = await run({ tasks: [defineTask({ name: 'gate', dependsOn: [a] })] })
      expect(statesOf(report)).toEqual({ a: 'passed', gate: 'passed' })
      expect(Object.keys(readTaskRecord(recordFile()).passed)).toEqual(['a'])
    })

    it('should print the lines of a task with its name in front, to stdout or stderr', async () => {
      const task = defineTask({
        name: 'talk',
        run({ log }) {
          log.log('one\ntwo')
          log.error('bad')
          log.line('out', 'stdout')
          log.line('err', 'stderr')
        },
      })
      await run({ tasks: [task] })
      expect(linesOfTasks()).toEqual([
        'stdout [talk]: one',
        'stdout [talk]: two',
        'stderr [talk]: bad',
        'stdout [talk]: out',
        'stderr [talk]: err',
      ])
    })

    it('should print when the run of a task starts, and when it ends with how long it took', async () => {
      const outside = new AbortController()
      const pass = defineTask({
        name: 'pass',
        run: ({ log }) => {
          return log.log('working')
        },
      })
      const fail = defineTask({
        name: 'fail',
        after: [pass],
        run: () => {
          throw new Error('no')
        },
      })
      const group = defineTask({ name: 'group', dependsOn: [pass] })
      await run({ tasks: [group, fail] })
      expect(
        lines.map((line) => {
          return line.replace(/\d+(\.\d)? m?s$/, '<time>')
        })
      ).toEqual([
        'stdout [pass]: started',
        'stdout [pass]: working',
        'stdout [pass]: passed in <time>',
        'stdout [fail]: started',
        'stderr [fail]: failed after <time>',
      ])

      // One that is asked to stop while it runs
      lines = []
      const stopped = defineTask({
        name: 'stopped',
        isSafeToKill: true,
        run: async ({ stopSignal }) => {
          outside.abort()
          await abortOf(stopSignal)
        },
      })
      await run({ tasks: [stopped], stopSignal: outside.signal })
      expect(lines[0]).toBe('stdout [stopped]: started')
      expect(lines[1]).toMatch(/^stderr \[stopped\]: stopped after \d+(\.\d)? m?s$/)
    })

    it('should put before each line what formatPrefix gives for the task, to style the name', async () => {
      const task = defineTask({
        name: 'talk',
        run({ log }) {
          log.log('one\ntwo')
          log.line('err', 'stderr')
        },
      })
      await run({
        tasks: [task],
        formatPrefix: (name) => {
          return `<${name}>`
        },
      })
      expect(linesOfTasks()).toEqual(['stdout <talk> one', 'stdout <talk> two', 'stderr <talk> err'])
      expect(lines[0]).toBe('stdout <talk> started')
    })

    it('should print to the console when it is given nowhere else', async () => {
      const log = vi.spyOn(console, 'log').mockImplementation(() => {})
      const error = vi.spyOn(console, 'error').mockImplementation(() => {})
      const task = defineTask({
        name: 'talk',
        run({ log: taskLog }) {
          taskLog.log('out')
          taskLog.error('err')
        },
      })
      await runTasks({ root, tasks: [task] })
      expect(log).toHaveBeenCalledWith('[talk]: out')
      expect(error).toHaveBeenCalledWith('[talk]: err')
    })
  })

  describe('the plan', () => {
    it('should give the plan before any task starts', async () => {
      const events: string[] = []
      const task = defineTask({
        name: 'a',
        run: () => {
          return void events.push('ran')
        },
      })
      const report = await run({
        tasks: [task],
        onPlan: async (plan) => {
          await sleep(5)
          events.push(`plan of ${plan.tasks.length}`)
        },
      })
      expect(events).toEqual(['plan of 1', 'ran'])
      expect(
        report.plan.tasks.map(({ task: { name } }) => {
          return name
        })
      ).toEqual(['a'])
    })

    it('should empty the folders of the named tasks before it plans', async () => {
      write('.cache/old.txt')
      write('dist/a.js')
      const build = defineTask({ name: 'build', run() {}, emptyBeforeRun: ['.cache', 'dist'] })
      const report = await run({ tasks: [build] })
      expect(report.plan.foldersToEmpty).toEqual(['.cache', 'dist'])
      expect(fs.existsSync(upath.join(root, '.cache/old.txt'))).toBe(false)
      expect(fs.existsSync(upath.join(root, 'dist'))).toBe(false)
    })

    it('should run nothing and empty nothing when the plan is refused', async () => {
      write('.cache/old.txt')
      const a = defineTask({ name: 'a', run: fails('ran'), emptyBeforeRun: ['.cache', '..'] })
      const report = await run({ tasks: [a] })
      expect(report).toMatchObject({ isPassed: false, tasks: [], leftRunning: [] })
      expect(report.plan.refusals).toEqual(['a: emptyBeforeRun names .., which is not inside the root'])
      expect(fs.existsSync(upath.join(root, '.cache/old.txt'))).toBe(true)
    })

    it('should run nothing and empty nothing when tool arguments are given to a task that takes none', async () => {
      write('.cache/old.txt')
      const a = defineTask({ name: 'a', run: fails('ran'), emptyBeforeRun: ['.cache'] })
      const report = await run({ tasks: [a], toolArgs: ['-x'] })
      expect(report).toMatchObject({ isPassed: false, tasks: [] })
      expect(report.plan.refusals).toEqual(['a starts no tool: it takes no tool arguments'])
      expect(fs.existsSync(upath.join(root, '.cache/old.txt'))).toBe(true)
    })

    it('should pass a run of no tasks', async () => {
      expect(await run({ tasks: [] })).toMatchObject({ isPassed: true, tasks: [] })
    })
  })

  describe('the record', () => {
    it('should write the record after every pass, so a task after it finds the entry already there', async () => {
      const a = defineTask({ name: 'a', inputFiles: ['src/a.ts'], run() {} })
      let entriesSeenByB: string[] = []
      const b = defineTask({
        name: 'b',
        dependsOn: [a],
        run: () => {
          return void (entriesSeenByB = Object.keys(readTaskRecord(recordFile()).passed))
        },
      })
      await run({ tasks: [b] })
      expect(entriesSeenByB).toEqual(['a'])
      expect(Object.keys(readTaskRecord(recordFile()).passed)).toEqual(['a', 'b'])
    })

    it('should never count the record file among the files of a task', async () => {
      const everything = defineTask({ name: 'everything', inputFiles: ['**'], granularity: 'file', run() {} })
      await run({ tasks: [everything] })
      expect(stateOf(await run({ tasks: [everything] }), 'everything').state).toBe('skipped')
      await run({ tasks: [everything], recordFile: 'record.json' })
      expect(stateOf(await run({ tasks: [everything], recordFile: 'record.json' }), 'everything').state).toBe(
        'skipped'
      )
    })

    it('should write the record to the file it is given', async () => {
      await run({ tasks: [defineTask({ name: 'a', run() {} })], recordFile: 'record.json' })
      expect(Object.keys(readTaskRecord(upath.join(root, 'record.json')).passed)).toEqual(['a'])
    })

    it('should leave the entry of a task that failed as it was', async () => {
      let shouldFail = false
      const lint = defineTask({
        name: 'lint',
        inputFiles: ['src/**'],
        granularity: 'file',
        run() {
          if (shouldFail) {
            throw new Error('lint errors')
          }
        },
      })
      await run({ tasks: [lint] })
      const before = readTaskRecord(recordFile())
      write('src/a.ts', 'changed')
      shouldFail = true
      const report = await run({ tasks: [lint] })
      expect(stateOf(report, 'lint')).toMatchObject({ state: 'failed', reason: 'lint errors' })
      expect(readTaskRecord(recordFile())).toEqual(before)
    })

    it('should count a pass with fix on in a run with fix off, and the reverse', async () => {
      // It edits its input files in place, and writes a report that it does not read, when fixing
      const lint = defineTask({
        name: 'lint',
        inputFiles: ['src/**'],
        fixable: { outputFiles: ['src/**', 'gen/report.txt'] },
        run({ isFix }) {
          if (isFix) {
            write('src/a.ts', 'fixed')
            write('gen/report.txt', 'fixed src/a.ts')
          }
        },
      })
      expect(statesOf(await run({ tasks: [lint], isFix: true }))).toEqual({ lint: 'passed' })
      expect(stateOf(await run({ tasks: [lint] }), 'lint')).toMatchObject({
        state: 'skipped',
        reason: 'nothing it reads changed',
      })
      write('src/b.ts', 'changed')
      expect(statesOf(await run({ tasks: [lint] }))).toEqual({ lint: 'passed' })
      expect(statesOf(await run({ tasks: [lint], isFix: true }))).toEqual({ lint: 'skipped' })
    })

    it('should run a task given arguments for its tool whatever the record says, and leave its entry as it was', async () => {
      const seen: Record<string, readonly string[]> = {}
      let shouldFail = false
      const install = defineTask({
        name: 'install',
        inputFiles: ['src/a.ts'],
        run: ({ toolArgs }) => {
          return void (seen.install = toolArgs)
        },
      })
      const lint = defineTask({
        name: 'lint',
        dependsOn: [install],
        inputFiles: ['src/**'],
        granularity: 'file',
        takesToolArgs: true,
        run({ toolArgs, files }) {
          seen.lint = [...toolArgs, ...files]
          if (shouldFail) {
            throw new Error('lint errors')
          }
        },
      })
      await run({ tasks: [lint] })
      expect(seen).toEqual({ install: [], lint: ['src/a.ts', 'src/b.ts'] })
      const before = readTaskRecord(recordFile())

      const report = await run({ tasks: [lint], selection: ['src/a.ts'], toolArgs: ['--max', '0'] })
      expect(statesOf(report)).toEqual({ install: 'skipped', lint: 'passed' })
      expect(seen.lint).toEqual(['--max', '0', 'src/a.ts'])
      expect(readTaskRecord(recordFile())).toEqual(before)

      shouldFail = true
      expect(statesOf(await run({ tasks: [lint], toolArgs: ['-x'] }))).toEqual({
        install: 'skipped',
        lint: 'failed',
      })
      expect(readTaskRecord(recordFile())).toEqual(before)
      shouldFail = false
      expect(statesOf(await run({ tasks: [lint] }))).toEqual({ install: 'skipped', lint: 'skipped' })
    })

    it('should drop removed files from the entry of a file task that has nothing to run', async () => {
      const lint = defineTask({ name: 'lint', inputFiles: ['src/**'], granularity: 'file', run() {} })
      await run({ tasks: [lint] })
      fs.removeSync(upath.join(root, 'src/b.ts'))
      const report = await run({ tasks: [lint] })
      expect(stateOf(report, 'lint')).toMatchObject({ state: 'skipped', reason: 'nothing to run: 1 file removed' })
      expect(Object.keys(readTaskRecord(recordFile()).passed.lint.inputFileHashes)).toEqual(['src/a.ts'])
    })
  })

  describe('a failure', () => {
    it('should stop the run: what waits is not run, and the failure is reported with what it threw', async () => {
      const error = new Error('2 errors')
      const bad = defineTask({
        name: 'bad',
        run() {
          throw error
        },
      })
      const after = defineTask({ name: 'after', dependsOn: [bad], run() {} })
      const other = defineTask({ name: 'other', run() {} })
      const report = await run({ tasks: [bad, other, after], concurrency: 1 })
      expect(report.isPassed).toBe(false)
      expect(stateOf(report, 'bad')).toMatchObject({ state: 'failed', reason: '2 errors', thrownError: error })
      expect(stateOf(report, 'after')).toMatchObject({ state: 'not run', reason: 'bad failed' })
      expect(stateOf(report, 'other')).toMatchObject({ state: 'not run', reason: 'the run stopped: bad failed' })
    })

    it('should not hold back a task that runs after it: only the stop of the run does', async () => {
      const bad = defineTask({ name: 'bad', run: fails('no') })
      const later = defineTask({ name: 'later', after: [bad], run() {} })
      const report = await run({ tasks: [later, bad] })
      expect(stateOf(report, 'later')).toMatchObject({ state: 'not run', reason: 'the run stopped: bad failed' })
    })

    it('should say what was thrown when it is not an error', async () => {
      const thrown: unknown = 'just a string'
      const bad = defineTask({
        name: 'bad',
        run() {
          throw thrown
        },
      })
      expect(stateOf(await run({ tasks: [bad] }), 'bad').reason).toBe('just a string')
    })

    it('should say the generic text where what was thrown has no text, or cannot be made text', async () => {
      for (const thrown of [undefined, Object.create(null)] as unknown[]) {
        const bad = defineTask({
          name: 'bad',
          run() {
            throw thrown
          },
        })
        expect(stateOf(await run({ tasks: [bad] }), 'bad').reason).toBe('Unknown error occurred.')
      }
    })

    it('should fail a task that takes longer than its timeoutMs, and abort its signal', async () => {
      let signal: AbortSignal | undefined
      const slow = defineTask({
        name: 'slow',
        timeoutMs: 20,
        run: ({ stopSignal }) => {
          signal = stopSignal
          return forever()
        },
      })
      const report = await run({ tasks: [slow] })
      expect(stateOf(report, 'slow')).toMatchObject({ state: 'failed', reason: 'took longer than 20 ms' })
      expect(signal?.aborted).toBe(true)
      expect(report.leftRunning).toEqual(['slow'])
      expect(readTaskRecord(recordFile()).passed).toEqual({})
    })
  })

  describe('stopping', () => {
    it('should abort the signal of what runs when the run is stopped from outside, and run nothing new', async () => {
      const outside = new AbortController()
      let signal: AbortSignal | undefined
      const long = defineTask({
        name: 'long',
        run: ({ stopSignal }) => {
          return new Promise<void>((resolve) => {
            signal = stopSignal
            stopSignal.addEventListener('abort', () => {
              return resolve()
            })
            outside.abort()
          })
        },
      })
      const next = defineTask({ name: 'next', dependsOn: [long], run() {} })
      const report = await run({ tasks: [next], stopSignal: outside.signal })
      expect(signal?.aborted).toBe(true)
      expect(report).toMatchObject({ isPassed: false, stopReason: 'it was asked to stop' })
      expect(stateOf(report, 'next')).toMatchObject({
        state: 'not run',
        reason: 'the run stopped: it was asked to stop',
      })
    })

    it('should run nothing when it is stopped before it starts', async () => {
      const outside = new AbortController()
      outside.abort()
      const report = await run({
        tasks: [defineTask({ name: 'a', run: fails('ran') })],
        stopSignal: outside.signal,
      })
      expect(stateOf(report, 'a').state).toBe('not run')
    })

    it('should let a task that is safe to kill go after the grace period, and name it as left running', async () => {
      const stuckStarted = handOff()
      const stuck = defineTask({
        name: 'stuck',
        isSafeToKill: true,
        run: () => {
          stuckStarted.reach()
          return forever()
        },
      })
      const bad = defineTask({
        name: 'bad',
        run: async () => {
          return stuckStarted.reached.then(fails('bad'))
        },
      })
      const report = await run({ tasks: [stuck, bad], stopGracePeriodMs: 20 })
      expect(stateOf(report, 'stuck').state).toBe('stopped')
      expect(report.leftRunning).toEqual(['stuck'])
      expect(report.fatalReason).toBeUndefined()
    })

    it('should wait for a task that is not safe to kill, at most its timeoutMs', async () => {
      let wasAsked = false
      const carefulStarted = handOff()
      const careful = defineTask({
        name: 'careful',
        timeoutMs: 80,
        run: ({ stopSignal }) => {
          stopSignal.addEventListener('abort', () => {
            return void (wasAsked = true)
          })
          carefulStarted.reach()
          return forever()
        },
      })
      const bad = defineTask({
        name: 'bad',
        run: async () => {
          return carefulStarted.reached.then(fails('bad'))
        },
      })
      const report = await run({ tasks: [careful, bad], stopGracePeriodMs: 5 })
      expect(wasAsked).toBe(true)
      expect(stateOf(report, 'careful')).toMatchObject({ state: 'stopped' })
      expect(stateOf(report, 'careful').durationMs).toBeGreaterThanOrEqual(70)
      expect(report.leftRunning).toEqual(['careful'])
    })

    it('should wait for a fixable task with fix on, though it is safe to kill', async () => {
      const fixerStarted = handOff()
      const fixer = defineTask({
        name: 'fixer',
        isSafeToKill: true,
        timeoutMs: 80,
        fixable: {},
        run: () => {
          fixerStarted.reach()
          return forever()
        },
      })
      const bad = defineTask({
        name: 'bad',
        run: async () => {
          return fixerStarted.reached.then(fails('bad'))
        },
      })
      const report = await run({ tasks: [fixer, bad], stopGracePeriodMs: 5, isFix: true })
      expect(stateOf(report, 'fixer').durationMs).toBeGreaterThanOrEqual(70)
    })
  })

  describe('a stop that the task heeds', () => {
    /**
     * A task that works on its files one by one, and stops when it is asked to. In its first run, after the first file
     * it says so (`firstFileHandled`) and waits until it is asked to stop: what the test does then happens while it runs.
     */
    const politeLint = (handled: string[], inputFiles = ['src/**'], firstFileHandled = handOff()) => {
      let runs = 0
      return defineTask({
        name: 'lint',
        inputFiles,
        granularity: 'file',
        run: async ({ files, stopSignal }) => {
          const isFirstRun = ++runs === 1
          for (const file of files) {
            if (stopSignal.aborted) {
              return
            }
            handled.push(file)
            if (isFirstRun) {
              firstFileHandled.reach()
              await abortOf(stopSignal)
            }
          }
        },
      })
    }

    it('should report a task that returned after its stop signal was aborted as stopped, and write no entry', async () => {
      write('src/c.ts')
      const handled: string[] = []
      const firstFileHandled = handOff()
      const bad = defineTask({
        name: 'bad',
        run: async () => {
          return firstFileHandled.reached.then(fails('bad'))
        },
      })
      const report = await run({ tasks: [politeLint(handled, ['src/**'], firstFileHandled), bad] })
      expect(stateOf(report, 'lint').state).toBe('stopped')
      expect(handled).toEqual(['src/a.ts'])
      expect(readTaskRecord(recordFile()).passed.lint).toBeUndefined()
      const next: string[] = []
      const quick = defineTask({
        name: 'lint',
        inputFiles: ['src/**'],
        granularity: 'file',
        run: ({ files }) => {
          return void next.push(...files)
        },
      })
      await run({ tasks: [quick] })
      expect(next).toEqual(['src/a.ts', 'src/b.ts', 'src/c.ts'])
    })

    it('should run again on all its files a task that was invalidated while it ran and returned early', async () => {
      write('src/c.ts')
      write('gen/other.md')
      const handled: string[] = []
      const firstFileHandled = handOff()
      const writer = defineTask({
        name: 'writer',
        outputFiles: ['gen/x.txt'],
        run: async () => {
          await firstFileHandled.reached
          write('gen/x.txt')
        },
      })
      const lint = politeLint(handled, ['src/**', 'gen/*.txt'], firstFileHandled)
      const report = await run({ tasks: [lint, writer] })
      expect(stateOf(report, 'lint')).toMatchObject({ state: 'passed', rerunCount: 1 })
      // Its files are always given sorted: once the first, then all of them again, gen/x.txt among them
      expect(handled).toEqual(['src/a.ts', 'gen/x.txt', 'src/a.ts', 'src/b.ts', 'src/c.ts'])
    })

    it('should not start the run of a task whose turn came while the run stopped', async () => {
      const outside = new AbortController()
      let asked = 0
      // The stop comes while the task decides: it asks for the graph again, since a task wrote a file
      const getImportGraph = () => {
        if (++asked === 2) {
          outside.abort()
        }
        return new Map()
      }
      const writer = defineTask({
        name: 'writer',
        outputFiles: ['gen/**'],
        run: () => {
          return write('gen/y.ts')
        },
      })
      let started = false
      const late = defineTask({
        name: 'late',
        dependsOn: [writer],
        run: () => {
          return void (started = true)
        },
      })
      const report = await run({ tasks: [late], getImportGraph, stopSignal: outside.signal })
      expect(started).toBe(false)
      expect(stateOf(report, 'late').state).toBe('stopped')
    })

    it('should name a task as left running when it was still deciding as the run ended', async () => {
      let asked = 0
      const decisionWaits = handOff()
      // The second time the graph is asked for, by `deciding` after the writer wrote a file, it never comes
      const getImportGraph = () => {
        if (++asked === 1) {
          return new Map()
        }
        decisionWaits.reach()
        return new Promise<Map<string, string[]>>(() => {})
      }
      const writer = defineTask({
        name: 'writer',
        outputFiles: ['gen/**'],
        run: () => {
          return write('gen/y.ts')
        },
      })
      const deciding = defineTask({ name: 'deciding', isSafeToKill: true, dependsOn: [writer], run() {} })
      const bad = defineTask({
        name: 'bad',
        run: async () => {
          return decisionWaits.reached.then(fails('bad'))
        },
      })
      const report = await run({ tasks: [writer, bad, deciding], getImportGraph, stopGracePeriodMs: 10 })
      expect(report.leftRunning).toEqual(['deciding'])
      expect(report.fatalReason).toBe('deciding does not stop')
    })
  })

  describe('teardown', () => {
    it('should run after the task and all that comes after it, and leave no entry', async () => {
      const order: string[] = []
      const step = (name: string) => {
        return () => {
          return void order.push(name)
        }
      }
      const stop = defineTask({ name: 'stop', run: step('stop') })
      const server = defineTask({ name: 'server', run: step('server'), teardown: [stop] })
      const test = defineTask({
        name: 'test',
        dependsOn: [server],
        run: async () => {
          return sleep(10).then(step('test'))
        },
      })
      const report = await run({ tasks: [test] })
      expect(order).toEqual(['server', 'test', 'stop'])
      expect(statesOf(report)).toEqual({ server: 'passed', test: 'passed', stop: 'passed' })
      expect(Object.keys(readTaskRecord(recordFile()).passed).sort()).toEqual(['server', 'test'])
    })

    it('should run while the run stops, and a failing teardown fails the run while other teardowns still run', async () => {
      const stopA = defineTask({ name: 'stop-a', run: fails('could not stop') })
      const stopB = defineTask({ name: 'stop-b', run() {} })
      const server = defineTask({ name: 'server', run() {}, teardown: [stopA, stopB] })
      const test = defineTask({ name: 'test', dependsOn: [server], run: fails('tests failed') })
      const report = await run({ tasks: [test], concurrency: 1 })
      expect(statesOf(report)).toEqual({
        'server': 'passed',
        'test': 'failed',
        'stop-a': 'failed',
        'stop-b': 'passed',
      })
    })

    it('should be skipped when the task that names it did not start', async () => {
      let stopRuns = 0
      const stop = defineTask({
        name: 'stop',
        run: () => {
          return void stopRuns++
        },
      })
      const server = defineTask({ name: 'server', inputFiles: ['src/**'], run() {}, teardown: [stop] })
      await run({ tasks: [server] })
      const report = await run({ tasks: [server] })
      expect(stopRuns).toBe(1)
      expect(stateOf(report, 'server').state).toBe('skipped')
      expect(stateOf(report, 'stop')).toMatchObject({
        state: 'skipped',
        reason: 'none of the tasks it tears down started (server)',
      })
    })

    it('should run as an ordinary dependency when the task that names it did not start', async () => {
      const shared = defineTask({ name: 'shared', inputFiles: ['src/a.ts'], run() {} })
      const owner = defineTask({ name: 'owner', inputFiles: ['src/b.ts'], run() {}, teardown: [shared] })
      const user = defineTask({ name: 'user', dependsOn: [shared], run() {} })
      await run({ tasks: [owner] })
      const report = await run({ tasks: [owner, user] })
      expect(stateOf(report, 'owner').state).toBe('skipped')
      expect(stateOf(report, 'shared')).toMatchObject({ state: 'passed' })
      expect(Object.keys(readTaskRecord(recordFile()).passed)).toContain('shared')
    })

    it('should run even when a task it runs after failed', async () => {
      const generate = defineTask({ name: 'generate', run: fails('no') })
      const stop = defineTask({ name: 'stop', after: [generate], run() {} })
      const server = defineTask({ name: 'server', run() {}, teardown: [stop] })
      const report = await run({ tasks: [server, generate], concurrency: 1 })
      expect(statesOf(report)).toMatchObject({ generate: 'failed', stop: 'passed' })
    })

    it('should run even when a task it reads from failed', async () => {
      write('gen/x.txt')
      const generate = defineTask({ name: 'generate', outputFiles: ['gen/**'], run: fails('no') })
      const stop = defineTask({ name: 'stop', inputFiles: ['gen/**'], run() {} })
      const server = defineTask({ name: 'server', run() {}, teardown: [stop] })
      const report = await run({ tasks: [server, generate], concurrency: 1 })
      expect(statesOf(report)).toMatchObject({ generate: 'failed', stop: 'passed' })
    })
  })

  describe('a task that wrote what another read', () => {
    // gen/ is there when the run is planned, so only the files tell what a writer writes
    beforeEach(() => {
      return write('gen/other.md')
    })

    describe('two that each write what the other reads', () => {
      const pairOf = (runOf: { a?: () => void; b?: () => void | Promise<void> } = {}) => {
        const a = defineTask({
          name: 'a',
          inputFiles: ['src/a.ts'],
          outputFiles: ['src/b.ts'],
          run: runOf.a ?? (() => {}),
        })
        const b = defineTask({
          name: 'b',
          inputFiles: ['src/b.ts', 'src/c.ts'],
          outputFiles: ['src/a.ts'],
          run: runOf.b ?? (() => {}),
        })
        return { a, b }
      }

      it('should never run the two at once', async () => {
        let running = 0
        let mostAtOnce = 0
        const slow = async () => {
          mostAtOnce = Math.max(mostAtOnce, ++running)
          await sleep(30)
          running--
        }
        const { a, b } = pairOf({ a: slow, b: slow })
        const report = await run({ tasks: [a, b], concurrency: 2 })
        expect(report.plan.refusals).toEqual([])
        expect(statesOf(report)).toEqual({ a: 'passed', b: 'passed' })
        expect(mostAtOnce).toBe(1)
      })

      it('should run the second however the first ended, and not after a failure stopped the run', async () => {
        write('src/c.ts')
        const first = pairOf()
        await run({ tasks: [first.a, first.b] })
        write('src/c.ts', 'changed')
        const skipped = await run({ tasks: [first.a, first.b] })
        expect(statesOf(skipped)).toEqual({ a: 'skipped', b: 'passed' })

        const failing = pairOf({ a: fails('no') })
        const failed = await run({ tasks: [failing.a, failing.b], isForced: true })
        expect(stateOf(failed, 'a').state).toBe('failed')
        expect(stateOf(failed, 'b')).toMatchObject({ state: 'not run', reason: 'the run stopped: a failed' })
      })

      it('should run the first again in a next round, not in the same one, when the second wrote what it read', async () => {
        const order: string[] = []
        const { a, b } = pairOf({
          a: () => {
            return void order.push('a')
          },
          b: () => {
            order.push('b')
            write('src/a.ts', 'rewritten')
          },
        })
        const report = await run({ tasks: [a, b] })
        expect(report.isPassed).toBe(true)
        expect(order).toEqual(['a', 'b', 'a'])
        expect(report.reruns).toEqual([
          {
            tasks: ['a'],
            because: [{ kind: 'readBeforeWritten', reader: 'a', writer: 'b', file: 'src/a.ts' }],
          },
        ])
        expect(stateOf(report, 'a')).toMatchObject({ state: 'passed', rerunCount: 1 })
        expect(stateOf(report, 'b').rerunCount).toBe(0)
      })
    })

    it('should run the reader again on what changed, when nothing ordered it after the writer', async () => {
      const seen: Seen[] = []
      // No file of gen/*.txt is there when the run is planned: nothing orders the two
      const reader = defineTask({
        name: 'reader',
        inputFiles: ['gen/*.txt', 'src/**'],
        granularity: 'file',
        run: (context) => {
          return void seen.push(seenOf(context))
        },
      })
      const writer = defineTask({
        name: 'writer',
        outputFiles: ['gen/*.txt'],
        run: () => {
          return write('gen/x.txt')
        },
      })
      const report = await run({ tasks: [reader, writer], concurrency: 1 })
      expect(seen).toEqual([
        {
          files: ['src/a.ts', 'src/b.ts'],
          changedFiles: ['src/a.ts', 'src/b.ts'],
          removedFiles: [],
          isEverything: true,
        },
        { files: ['gen/x.txt'], changedFiles: ['gen/x.txt'], removedFiles: [], isEverything: false },
      ])
      expect(stateOf(report, 'reader')).toMatchObject({ state: 'passed', rerunCount: 1 })
    })

    it('should run again a reader of a config file it wrote, and leave a task that reads none of it', async () => {
      let readerRuns = 0
      let bystanderRuns = 0
      const reader = defineTask({
        name: 'reader',
        configFiles: ['gen/config.json'],
        run: () => {
          return void readerRuns++
        },
      })
      const bystander = defineTask({
        name: 'bystander',
        inputFiles: ['src/**'],
        run: () => {
          return void bystanderRuns++
        },
      })
      const writer = defineTask({
        name: 'writer',
        outputFiles: ['gen/*.json'],
        run: () => {
          return write('gen/config.json')
        },
      })
      const report = await run({ tasks: [reader, bystander, writer], concurrency: 1 })
      expect([readerRuns, bystanderRuns]).toEqual([2, 1])
      expect(stateOf(report, 'reader').rerunCount).toBe(1)
    })

    it("should run again a 'related' reader of a file that its input files import", async () => {
      write('test/a.test.ts')
      const seen: Seen[] = []
      const test = defineTask({
        name: 'test',
        inputFiles: ['test/**'],
        granularity: 'related',
        run: (context) => {
          return void seen.push(seenOf(context))
        },
      })
      const writer = defineTask({
        name: 'writer',
        outputFiles: ['gen/**'],
        run: () => {
          return write('gen/y.ts')
        },
      })
      const getImportGraph = () => {
        return new Map([['test/a.test.ts', ['gen/y.ts']]])
      }
      const report = await run({ tasks: [test, writer], concurrency: 1, getImportGraph })
      expect(stateOf(report, 'test').rerunCount).toBe(1)
      expect(seen.at(-1)).toMatchObject({ files: ['test/a.test.ts'], changedFiles: ['test/a.test.ts'] })
    })

    it('should run again a reader that was skipped, and one whose run has nothing to do then passes', async () => {
      const runs: string[] = []
      const reader = defineTask({
        name: 'reader',
        inputFiles: ['gen/*.txt'],
        granularity: 'file',
        run: ({ files }) => {
          return void runs.push(...files)
        },
      })
      const writer = defineTask({
        name: 'writer',
        outputFiles: ['gen/*.txt'],
        run: () => {
          return write('gen/x.txt')
        },
      })
      const report = await run({ tasks: [reader, writer], concurrency: 1, selection: ['src'] })
      expect(stateOf(report, 'reader')).toMatchObject({ state: 'passed', rerunCount: 1 })
      expect(runs).toEqual([])
    })

    it('should let a declared order stand: a reader declared before the writer runs again in a next round', async () => {
      let readerRuns = 0
      const reader = defineTask({
        name: 'reader',
        inputFiles: ['gen/**'],
        run: () => {
          return void readerRuns++
        },
      })
      const writer = defineTask({
        name: 'writer',
        dependsOn: [reader],
        outputFiles: ['gen/**'],
        run: () => {
          return write('gen/x.txt')
        },
      })
      const report = await run({ tasks: [writer] })
      expect(readerRuns).toBe(2)
      expect(report.reruns).toEqual([
        {
          tasks: ['reader', 'writer'],
          because: [{ kind: 'readBeforeWritten', reader: 'reader', writer: 'writer', file: 'gen/x.txt' }],
        },
      ])
      expect(stateOf(report, 'reader')).toMatchObject({ state: 'passed', rerunCount: 1 })
    })

    it('should let an order of after stand the same way, and run it after the task it names', async () => {
      const order: string[] = []
      const reader = defineTask({
        name: 'reader',
        inputFiles: ['gen/**'],
        run: async () => {
          return sleep(10).then(() => {
            return void order.push('reader')
          })
        },
      })
      const writer = defineTask({
        name: 'writer',
        after: [reader],
        outputFiles: ['gen/**'],
        run() {
          order.push('writer')
          write('gen/x.txt')
        },
      })
      const report = await run({ tasks: [writer, reader] })
      expect(order).toEqual(['reader', 'writer', 'reader', 'writer'])
      expect(statesOf(report)).toEqual({ reader: 'passed', writer: 'passed' })
      expect(
        report.reruns.map(({ tasks }) => {
          return tasks
        })
      ).toEqual([['reader', 'writer']])
    })

    it('should take what a fixable task writes as written by it only with fix on', async () => {
      const reads: string[] = []
      const reader = defineTask({
        name: 'reader',
        inputFiles: ['gen/**'],
        run: () => {
          return void reads.push('reader')
        },
      })
      // It writes the file also with fix off, where it does not say it writes it
      const fixer = defineTask({
        name: 'fixer',
        fixable: { outputFiles: ['gen/**'], after: [reader] },
        run: () => {
          return write('gen/x.txt', `fixed ${reads.length > 0}`)
        },
      })
      const fixing = await run({ tasks: [fixer, reader], isFix: true })
      expect(fixing.reruns).toEqual([
        {
          tasks: ['reader', 'fixer'],
          because: [{ kind: 'readBeforeWritten', reader: 'reader', writer: 'fixer', file: 'gen/x.txt' }],
        },
      ])
      fs.removeSync(upath.join(root, 'gen'))
      const checking = await run({ tasks: [reader, fixer], concurrency: 1 })
      expect(statesOf(checking)).toEqual({ reader: 'passed', fixer: 'passed' })
      expect(stateOf(checking, 'reader').rerunCount).toBe(0)
      expect(checking.reruns).toEqual([])
    })

    it('should end the run when it would run again a task after a teardown of what it needs started', async () => {
      write('gen/other.md')
      const events: string[] = []
      const stopped = handOff()
      const stop = defineTask({
        name: 'stop',
        run: () => {
          events.push('stop')
          stopped.reach()
        },
      })
      const server = defineTask({
        name: 'server',
        run: () => {
          return void events.push('server')
        },
        teardown: [stop],
      })
      const e2e = defineTask({
        name: 'e2e',
        dependsOn: [server],
        inputFiles: ['gen/*.txt'],
        run: () => {
          return void events.push('e2e')
        },
      })
      // It writes what e2e reads only once the server's teardown has run
      const generate = defineTask({
        name: 'generate',
        outputFiles: ['gen/x.txt'],
        run: async () => {
          await stopped.reached
          write('gen/x.txt')
        },
      })
      const report = await run({ tasks: [e2e, generate] })
      expect(events).toEqual(['server', 'e2e', 'stop'])
      expect(report.isPassed).toBe(false)
      expect(report.fatalReason).toBe(
        'generate wrote gen/x.txt, which e2e reads, after stop, a teardown, started: declare that e2e depends on generate'
      )
    })

    it('should not run again a task that rewrites its own files', async () => {
      let runs = 0
      const fix = defineTask({
        name: 'fix',
        inputFiles: ['src/**'],
        outputFiles: ['src/**'],
        granularity: 'file',
        run: () => {
          runs++
          write('src/a.ts', 'fixed')
        },
      })
      await run({ tasks: [fix] })
      expect(runs).toBe(1)
      expect(stateOf(await run({ tasks: [fix] }), 'fix').state).toBe('skipped')
    })

    it('should run two writers of files that are not there yet before their reader, however long they take', async () => {
      const reader = defineTask({ name: 'reader', inputFiles: ['gen/**'], granularity: 'file', run() {} })
      const one = defineTask({
        name: 'one',
        outputFiles: ['gen/one/**'],
        run: async () => {
          return sleep(20).then(() => {
            return write('gen/one/x.txt')
          })
        },
      })
      const two = defineTask({
        name: 'two',
        outputFiles: ['gen/two/**'],
        run: async () => {
          return sleep(60).then(() => {
            return write('gen/two/y.txt')
          })
        },
      })
      const report = await run({ tasks: [reader, one, two] })
      expect(report.isPassed).toBe(true)
      expect(stateOf(report, 'reader').rerunCount).toBe(0)
    })

    it('should end the run when a reader would be run again a second time', async () => {
      const reader = defineTask({ name: 'reader', inputFiles: ['gen/*.txt'], granularity: 'file', run() {} })
      const one = defineTask({
        name: 'one',
        outputFiles: ['gen/one.txt'],
        run: () => {
          return write('gen/one.txt')
        },
      })
      const two = defineTask({
        name: 'two',
        dependsOn: [one],
        outputFiles: ['gen/two.txt'],
        run: () => {
          return write('gen/two.txt')
        },
      })
      const report = await run({ tasks: [reader, two], concurrency: 1 })
      expect(report.isPassed).toBe(false)
      expect(report.fatalReason).toBe(
        'reader would be invalidated a second time in this run: one wrote gen/one.txt; then two wrote gen/two.txt. ' +
          'The tasks that invalidate it undo each other'
      )
    })

    it('should never trust a hash kept from before for a file that a task of the run may write', async () => {
      const seen: Seen[] = []
      const reader = defineTask({
        name: 'reader',
        inputFiles: ['src/**'],
        granularity: 'file',
        run: (context) => {
          return void seen.push(seenOf(context))
        },
      })
      await run({ tasks: [reader] })
      // The writer rewrites src/a.ts with content of the same size, at once: only its hash tells
      const writer = defineTask({
        name: 'writer',
        outputFiles: ['src/a.ts'],
        run: () => {
          return write('src/a.ts', 'src/a.TS')
        },
      })
      await run({ tasks: [reader, writer] })
      expect(seen.at(-1)?.files).toEqual(['src/a.ts'])
      expect(read('src/a.ts')).toBe('src/a.TS')
    })

    it('should hash again after a task ran: it may have written a file without saying so', async () => {
      const seen: Seen[] = []
      const check = (dependsOn: ReturnType<typeof defineTask>[] = []) => {
        return defineTask({
          name: 'check',
          dependsOn,
          inputFiles: ['src/a.ts'],
          granularity: 'file',
          run: (context) => {
            return void seen.push(seenOf(context))
          },
        })
      }
      await run({ tasks: [check()] })
      // sneaky changes src/a.ts without declaring it: the check after it still sees the change at its turn
      const sneaky = defineTask({
        name: 'sneaky',
        run: () => {
          return write('src/a.ts', 'sneaky')
        },
      })
      const report = await run({ tasks: [check([sneaky])] })
      expect(stateOf(report, 'check').state).toBe('passed')
      expect(seen.at(-1)?.files).toEqual(['src/a.ts'])
    })
  })

  describe('the import graph', () => {
    it('should ask for it before it plans, and again before a decision after a task wrote files', async () => {
      write('test/a.test.ts')
      write('lib/x.ts')
      const graphs = [
        new Map([['test/a.test.ts', ['lib/x.ts']]]),
        new Map([['test/a.test.ts', ['lib/x.ts', 'gen/y.ts']]]),
      ]
      let asked = 0
      const getImportGraph = vi.fn(async () => {
        return graphs[Math.min(asked++, 1)]
      })
      const seen: Seen[] = []
      const test = defineTask({
        name: 'test',
        inputFiles: ['test/**'],
        granularity: 'related',
        run: (context) => {
          return void seen.push(seenOf(context))
        },
      })
      await run({ tasks: [test], getImportGraph })
      expect(getImportGraph).toHaveBeenCalledTimes(1)

      write('lib/x.ts', 'changed')
      const writer = defineTask({
        name: 'writer',
        outputFiles: ['gen/**'],
        run: () => {
          return write('gen/y.ts')
        },
      })
      const quiet = defineTask({ name: 'quiet', run() {} })
      const report = await run({ tasks: [writer, quiet, test], getImportGraph, concurrency: 1 })
      expect(report.isPassed).toBe(true)
      expect(getImportGraph).toHaveBeenCalledTimes(3)
      expect(seen.at(-1)).toEqual({
        files: ['test/a.test.ts'],
        changedFiles: ['test/a.test.ts'],
        removedFiles: [],
        isEverything: true,
      })
    })

    it('should never take as tested a mix of files that no run saw: a narrowed run, then a file put back', async () => {
      write('test/a.test.ts', 'A0')
      write('test/b.test.ts', 'B0')
      write('lib/x.ts', 'X0')
      const getImportGraph = () => {
        return new Map([
          ['test/a.test.ts', ['lib/x.ts']],
          ['test/b.test.ts', ['lib/x.ts']],
        ])
      }
      const tested: string[][] = []
      const test = defineTask({
        name: 'test',
        inputFiles: ['test/**'],
        granularity: 'related',
        run: ({ files }) => {
          return void tested.push([...files])
        },
      })
      await run({ tasks: [test], getImportGraph })
      write('test/a.test.ts', 'A1')
      write('lib/x.ts', 'X1')
      await run({ tasks: [test], getImportGraph, selection: ['test/a.test.ts'] })
      // lib/x.ts is put back: a was tested with A1 and X1 only, b with B0 and X0
      write('lib/x.ts', 'X0')
      const report = await run({ tasks: [test], getImportGraph })
      expect(stateOf(report, 'test').state).toBe('passed')
      expect(tested.at(-1)).toEqual(['test/a.test.ts'])
    })

    it('should run what imported a file that is gone, also when a narrowed run left it out', async () => {
      write('test/a.test.ts', 'A0')
      write('test/b.test.ts', 'B0')
      write('lib/x.ts', 'X0')
      let graph = new Map([
        ['test/a.test.ts', ['lib/x.ts']],
        ['test/b.test.ts', ['lib/x.ts']],
      ])
      const tested: string[][] = []
      const test = defineTask({
        name: 'test',
        inputFiles: ['test/**'],
        granularity: 'related',
        run: ({ files }) => {
          return void tested.push([...files])
        },
      })
      const getImportGraph = () => {
        return graph
      }
      await run({ tasks: [test], getImportGraph })
      write('lib/x.ts', 'X1')
      await run({ tasks: [test], getImportGraph, selection: ['test/b.test.ts'] })
      fs.removeSync(upath.join(root, 'lib/x.ts'))
      graph = new Map([
        ['test/a.test.ts', []],
        ['test/b.test.ts', []],
      ])
      await run({ tasks: [test], getImportGraph })
      expect(tested.at(-1)).toEqual(['test/a.test.ts', 'test/b.test.ts'])
    })

    it('should follow a graph given in another form, also one asked for again during the run', async () => {
      write('test/a.test.ts')
      write('lib/x.ts')
      const backslashed = (file: string) => {
        return upath.join(root, file).replaceAll('/', '\\')
      }
      const getImportGraph = () => {
        return new Map([[backslashed('test/a.test.ts'), [backslashed('lib/x.ts')]]])
      }
      const test = defineTask({ name: 'test', inputFiles: ['test/**'], granularity: 'related', run() {} })
      await run({ tasks: [test], getImportGraph })
      // A writer makes the run ask for the graph again before the test's turn
      const writer = defineTask({
        name: 'writer',
        outputFiles: ['out/**'],
        run: () => {
          return write('out/x.txt')
        },
      })
      const report = await run({ tasks: [writer, test], getImportGraph, concurrency: 1 })
      expect(stateOf(report, 'test').state).toBe('skipped')
      write('lib/x.ts', 'changed')
      expect(stateOf(await run({ tasks: [test], getImportGraph }), 'test').state).toBe('passed')
    })

    it('should fail the task whose decision could not get the graph', async () => {
      const getImportGraph = vi
        .fn<() => Promise<Map<string, string[]>>>()
        .mockResolvedValueOnce(new Map())
        .mockRejectedValue(new Error('no graph'))
      const writer = defineTask({
        name: 'writer',
        outputFiles: ['gen/**'],
        run: () => {
          return write('gen/y.ts')
        },
      })
      const after = defineTask({ name: 'after', dependsOn: [writer], run() {} })
      const report = await run({ tasks: [after], getImportGraph })
      expect(stateOf(report, 'after')).toMatchObject({ state: 'failed', reason: 'no graph' })
    })
  })

  describe('rounds', () => {
    /** A fixer of the files under src: with fix on, it writes each file as `fix` makes it, when that differs. */
    const fixerOf = (name: string, fix: (content: string) => string, after: Task[] = []) => {
      const runs: string[][] = []
      const task = defineTask({
        name,
        inputFiles: ['src/**'],
        granularity: 'file',
        fixable: { outputFiles: ['src/**'], after },
        run: ({ files, isFix }) => {
          runs.push([...files])
          for (const file of isFix ? files : []) {
            if (fix(read(file)) !== read(file)) {
              write(file, fix(read(file)))
            }
          }
        },
      })
      return { task, runs }
    }
    const wrote = (writer: string, file: string, reader: string) => {
      return { kind: 'readBeforeWritten', reader, writer, file }
    }

    it('should run again, on the rewritten file, a task that read it before a task declared after it rewrote it', async () => {
      const lint = fixerOf('lint', (content) => {
        return content
      })
      const fmt = fixerOf(
        'fmt',
        (content) => {
          return content === 'bad' ? 'good' : content
        },
        [lint.task]
      )
      const gate = defineTask({ name: 'gate', dependsOn: [lint.task, fmt.task] })
      write('src/a.ts', 'bad')
      const report = await run({ tasks: [gate], isFix: true })
      expect(report.isPassed).toBe(true)
      expect(lint.runs).toEqual([['src/a.ts', 'src/b.ts'], ['src/a.ts']])
      expect(fmt.runs).toHaveLength(1)
      expect(report.reruns).toEqual([{ tasks: ['lint'], because: [wrote('fmt', 'src/a.ts', 'lint')] }])
      expect(stateOf(report, 'lint')).toMatchObject({ state: 'passed', rerunCount: 1 })
      expect(stateOf(report, 'gate')).toMatchObject({ state: 'passed', rerunCount: 0 })

      // The record is of the files as the run left them: the next run skips everything
      const next = await run({ tasks: [gate], isFix: true })
      expect(statesOf(next)).toEqual({ lint: 'skipped', fmt: 'skipped', gate: 'passed' })
    })

    it('should run again what a rerun makes stale, a round for each', async () => {
      const lint = fixerOf('lint', (content) => {
        return content.replace('BAD', 'good')
      })
      const fmt = fixerOf(
        'fmt',
        (content) => {
          return content.toUpperCase()
        },
        [lint.task]
      )
      write('src/a.ts', 'bad')
      const report = await run({ tasks: [lint.task, fmt.task], isFix: true, selection: ['src/a.ts'] })
      expect(report.isPassed).toBe(true)
      expect(read('src/a.ts')).toBe('GOOD')
      expect(report.reruns).toEqual([
        { tasks: ['lint', 'fmt'], because: [wrote('fmt', 'src/a.ts', 'lint')] },
        { tasks: ['lint'], because: [wrote('fmt', 'src/a.ts', 'lint')] },
      ])
      expect(stateOf(report, 'lint').rerunCount).toBe(2)
    })

    it('should end the run, naming them, when tasks still undo each other after three rounds', async () => {
      const lint = fixerOf('lint', () => {
        return 'lint'
      })
      const fmt = fixerOf(
        'fmt',
        () => {
          return 'fmt'
        },
        [lint.task]
      )
      const report = await run({ tasks: [lint.task, fmt.task], isFix: true })
      expect(report.isPassed).toBe(false)
      expect(report.fatalReason).toBe(
        'still stale after 3 rounds of running again, the tasks undo each other: fmt wrote src/a.ts after lint read it'
      )
      expect(lint.runs).toHaveLength(4)
      expect(report.reruns).toHaveLength(3)
      expect(statesOf(report)).toEqual({ lint: 'passed', fmt: 'passed' })
    })

    it('should run nothing again without fix: the fixers write nothing', async () => {
      const lint = fixerOf('lint', () => {
        return 'lint'
      })
      const fmt = fixerOf(
        'fmt',
        () => {
          return 'fmt'
        },
        [lint.task]
      )
      const report = await run({ tasks: [lint.task, fmt.task] })
      expect(report.isPassed).toBe(true)
      expect(report.reruns).toEqual([])
      expect([lint.runs.length, fmt.runs.length]).toEqual([1, 1])
    })

    it('should fail the run when a task fails when run again, and leave what was not to run as it was', async () => {
      let lintRuns = 0
      const lint = defineTask({
        name: 'lint',
        inputFiles: ['src/**'],
        run: () => {
          if (++lintRuns > 1) {
            throw new Error('lint error')
          }
        },
      })
      const fmt = fixerOf(
        'fmt',
        () => {
          return 'fmt'
        },
        [lint]
      )
      const other = defineTask({ name: 'other', inputFiles: ['other/**'], run() {} })
      write('other/x.txt')
      const report = await run({ tasks: [lint, fmt.task, other], isFix: true, concurrency: 1 })
      expect(report.isPassed).toBe(false)
      expect(statesOf(report)).toEqual({ lint: 'failed', fmt: 'not run', other: 'passed' })
      expect(stateOf(report, 'lint')).toMatchObject({ reason: 'lint error', rerunCount: 1 })
      expect(report.reruns).toEqual([
        {
          tasks: ['lint'],
          because: [wrote('fmt', 'src/a.ts', 'lint')],
        },
      ])
    })

    it('should not force a later round, nor run again the task given tool arguments', async () => {
      const reader = defineTask({ name: 'reader', inputFiles: ['gen/**'], run() {} })
      const check = defineTask({ name: 'check', inputFiles: ['src/**'], after: [reader], run() {} })
      let toolRuns = 0
      const tool = defineTask({
        name: 'tool',
        dependsOn: [reader, check],
        takesToolArgs: true,
        inputFiles: ['src/**'],
        outputFiles: ['gen/**'],
        run: () => {
          write('gen/x.txt', String(++toolRuns))
        },
      })
      const report = await run({ tasks: [tool], toolArgs: ['-x'], isForced: true })
      expect(toolRuns).toBe(1)
      expect(report.reruns).toEqual([{ tasks: ['reader'], because: [wrote('tool', 'gen/x.txt', 'reader')] }])
      expect(stateOf(report, 'check').rerunCount).toBe(0)
    })
  })
})
