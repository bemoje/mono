import type { ImportGraph } from '../types/ImportGraph'
import type { Plan } from '../types/Plan'
import type { Task } from '../types/Task'
import type { TaskOptions } from '../types/TaskOptions'
import { afterEach } from 'vitest'
import assert from 'node:assert'
import { beforeEach } from 'vitest'
import { decideTask } from '../decideTask'
import { defineTask } from '../defineTask'
import { describe } from 'vitest'
import { entryAfterPass } from '../entryAfterPass'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { hashTaskFiles } from '../hashTaskFiles'
import { it } from 'vitest'
import os from 'node:os'
import { planRun } from '../planRun'
import upath from 'upath'
import { writeTaskRecord } from '../writeTaskRecord'

const run = () => {}
const namesOf = (plan: Plan) => {
  return plan.tasks.map(({ task }) => {
    return task.name
  })
}
/** The file system of the temp folder finds a path whatever its case (Windows, macOS). */
const isCaseInsensitiveFs = fs.existsSync(os.tmpdir().toUpperCase()) && fs.existsSync(os.tmpdir().toLowerCase())
const plannedOf = (plan: Plan, name: string) => {
  const planned = plan.tasks.find(({ task }) => {
    return task.name === name
  })
  assert.ok(planned, name)
  return planned
}

describe(planRun.name, () => {
  let root: string
  const write = (...files: string[]) => {
    return files.forEach((file) => {
      return fs.outputFileSync(upath.join(root, file), file)
    })
  }

  /** Records a pass of the task on all its files as they are now, as a run would. */
  const recordPass = async (task: Task, importGraph?: ImportGraph) => {
    const files = await hashTaskFiles(task, { root, ...(importGraph ? { importGraph } : {}) })
    const at = { task, files, selection: [], root, ...(importGraph ? { importGraph } : {}) }
    const entry = entryAfterPass({
      ...at,
      decision: decideTask({ ...at, entry: undefined, isForced: true }),
      previousEntry: undefined,
      filesAtTurn: files,
      outputFileHashesAfterRun: files.outputFileHashes,
      passedAtMs: 1,
    })
    writeTaskRecord(upath.join(root, '.cache/tasks/record.json'), { passed: { [task.name]: entry! } })
  }

  beforeEach(() => {
    root = upath.normalize(fs.mkdtempSync(upath.join(os.tmpdir(), 'plan-run-')))
    write('src/a.ts', 'src/b.ts', 'dist/a.js', 'config.json')
  })
  afterEach(() => {
    fs.removeSync(root)
  })

  it('examples', async () => {
    const install = defineTask({
      name: 'install',
      run,
      inputFiles: ['package.json'],
      outputFiles: ['node_modules/**'],
    })
    const build = defineTask({
      name: 'build',
      run,
      dependsOn: [install],
      inputFiles: ['src/**'],
      outputFiles: ['dist/**'],
    })
    const test = defineTask({ name: 'test', run, inputFiles: ['dist/**'], granularity: 'related' })
    const gate = defineTask({ name: 'gate', dependsOn: [test, build] })

    const plan = await planRun({ root, tasks: [gate] })
    assert.deepStrictEqual(plan.refusals, [])
    // test reads dist/a.js, which build writes: build comes first, though nothing declares it
    assert.deepStrictEqual(namesOf(plan), ['install', 'build', 'test', 'gate'])
    assert.deepStrictEqual(plannedOf(plan, 'test').runsAfter, [
      { before: 'build', after: 'test', kind: 'writesWhatItReads', file: 'dist/a.js' },
    ])
    assert.strictEqual(plannedOf(plan, 'build').decision.reason, 'no pass recorded')
  })

  describe('the tasks of the run', () => {
    it('should take every task reached through dependsOn and teardown, each once', async () => {
      const stop = defineTask({ name: 'stop', run })
      const install = defineTask({ name: 'install', run })
      const server = defineTask({ name: 'server', run, dependsOn: [install], teardown: [stop] })
      const test = defineTask({ name: 'test', run, dependsOn: [server, install] })
      const plan = await planRun({ root, tasks: [test, install] })
      expect(namesOf(plan)).toEqual(['install', 'server', 'test', 'stop'])
      expect(
        plan.tasks.map(({ isNamed }) => {
          return isNamed
        })
      ).toEqual([true, false, true, false])
      expect(plannedOf(plan, 'stop').teardownOf).toEqual(['server'])
      expect(plannedOf(plan, 'test').teardownOf).toEqual([])
    })

    it('should keep the order the tasks are named in where nothing orders them', async () => {
      const [a, b, c] = ['a', 'b', 'c'].map((name) => {
        return defineTask({ name, run })
      })
      expect(namesOf(await planRun({ root, tasks: [c, a, b] }))).toEqual(['c', 'a', 'b'])
    })

    it('should refuse two tasks of one name', async () => {
      const a1 = defineTask({ name: 'a', run })
      const a2 = defineTask({ name: 'a', run })
      const b = defineTask({ name: 'b', run, dependsOn: [a2] })
      const plan = await planRun({ root, tasks: [a1, b, a2] })
      expect(plan.refusals).toEqual(['two tasks are named a'])
      expect(plan.tasks).toEqual([])
    })
  })

  describe('the order', () => {
    it('should put a dependency first', async () => {
      const a = defineTask({ name: 'a', run })
      const b = defineTask({ name: 'b', run, dependsOn: [a] })
      const plan = await planRun({ root, tasks: [b] })
      expect(namesOf(plan)).toEqual(['a', 'b'])
      expect(plannedOf(plan, 'b').runsAfter).toEqual([{ before: 'a', after: 'b', kind: 'dependsOn' }])
    })

    it('should put a teardown after the task and everything in the run that depends on it', async () => {
      const stop = defineTask({ name: 'stop', run })
      const server = defineTask({ name: 'server', run, teardown: [stop] })
      const test = defineTask({ name: 'test', run, dependsOn: [server] })
      const e2e = defineTask({ name: 'e2e', run, dependsOn: [test] })
      const other = defineTask({ name: 'other', run })
      const plan = await planRun({ root, tasks: [stop, e2e, other] })
      expect(namesOf(plan)).toEqual(['other', 'server', 'test', 'e2e', 'stop'])
      expect(plannedOf(plan, 'stop').runsAfter).toEqual([
        { before: 'server', after: 'stop', kind: 'teardown', teardownOf: 'server' },
        { before: 'test', after: 'stop', kind: 'teardown', teardownOf: 'server' },
        { before: 'e2e', after: 'stop', kind: 'teardown', teardownOf: 'server' },
      ])
    })

    it('should put a teardown after everything that comes after the task that names it, through any edge', async () => {
      const stop = defineTask({ name: 'stop', run })
      const server = defineTask({ name: 'server', run, outputFiles: ['dist/**'], teardown: [stop] })
      const reader = defineTask({ name: 'reader', run, inputFiles: ['dist/**'] })
      const after = defineTask({ name: 'after', run, dependsOn: [reader] })
      const plan = await planRun({ root, tasks: [server, after] })
      expect(namesOf(plan)).toEqual(['server', 'reader', 'after', 'stop'])
      expect(
        plannedOf(plan, 'stop').runsAfter.map(({ before }) => {
          return before
        })
      ).toEqual(['server', 'reader', 'after'])
    })

    it('should put a teardown after the teardowns of what comes after its task, and reach it through edges', async () => {
      // The client comes after the server, and the server's teardown after the client, through files only
      write('gen/a.txt')
      write('gen/log.txt')
      const stopServer = defineTask({ name: 'stop-server', run, inputFiles: ['gen/log.txt'] })
      const server = defineTask({ name: 'server', run, outputFiles: ['gen/a.txt'], teardown: [stopServer] })
      const client = defineTask({ name: 'client', run, inputFiles: ['gen/a.txt'], outputFiles: ['gen/log.txt'] })
      const plan = await planRun({ root, tasks: [server, client] })
      expect(plan.refusals).toEqual([])
      expect(plannedOf(plan, 'stop-server').runsAfter).toEqual([
        { before: 'server', after: 'stop-server', kind: 'teardown', teardownOf: 'server' },
        { before: 'client', after: 'stop-server', kind: 'teardown', teardownOf: 'server' },
        { before: 'client', after: 'stop-server', kind: 'writesWhatItReads', file: 'gen/log.txt' },
      ])

      // The teardown of a task that comes after the server comes before the server's teardown
      const stopClient = defineTask({ name: 'stop-client', run })
      const tornDownClient = defineTask({ name: 'client', run, inputFiles: ['gen/a.txt'], teardown: [stopClient] })
      const chained = await planRun({ root, tasks: [server, tornDownClient] })
      expect(namesOf(chained)).toEqual(['server', 'client', 'stop-client', 'stop-server'])
      expect(
        plannedOf(chained, 'stop-server').runsAfter.map(({ before }) => {
          return before
        })
      ).toEqual(['server', 'client', 'stop-client'])
    })

    it('should not order two teardowns of one task after each other', async () => {
      const stopA = defineTask({ name: 'stop-a', run })
      const stopB = defineTask({ name: 'stop-b', run })
      const server = defineTask({ name: 'server', run, teardown: [stopA, stopB] })
      const plan = await planRun({ root, tasks: [server] })
      expect(plan.refusals).toEqual([])
      expect(
        plannedOf(plan, 'stop-b').runsAfter.map(({ before }) => {
          return before
        })
      ).toEqual(['server'])
    })

    it('should keep both orders of a teardown that also depends on something', async () => {
      const server = defineTask({ name: 'server', run })
      const stop = defineTask({ name: 'stop', run, dependsOn: [server] })
      const named = defineTask({ name: 'named', run, dependsOn: [server], teardown: [stop] })
      const plan = await planRun({ root, tasks: [named] })
      expect(plan.refusals).toEqual([])
      expect(
        plannedOf(plan, 'stop').runsAfter.map(({ before }) => {
          return before
        })
      ).toEqual(['server', 'named'])
    })

    describe('writer before reader', () => {
      it("should put the writer first when the reader's files are named by the writer's output", async () => {
        const reader = defineTask({ name: 'reader', run, inputFiles: ['src/**'], configFiles: ['config.json'] })
        const writer = defineTask({ name: 'writer', run, outputFiles: ['config.*'] })
        const plan = await planRun({ root, tasks: [reader, writer] })
        expect(namesOf(plan)).toEqual(['writer', 'reader'])
        expect(plannedOf(plan, 'reader').runsAfter).toEqual([
          { before: 'writer', after: 'reader', kind: 'writesWhatItReads', file: 'config.json' },
        ])
      })

      it("should put the writer first when its files are named by the reader's globs", async () => {
        const reader = defineTask({ name: 'reader', run, inputFiles: ['dist/*.js', '!dist/b.js'] })
        const writer = defineTask({ name: 'writer', run, outputFiles: ['dist/**'] })
        expect(namesOf(await planRun({ root, tasks: [reader, writer] }))).toEqual(['writer', 'reader'])
      })

      it("should take what a 'related' reader's input files import as what it reads", async () => {
        write('test/a.test.ts', 'gen/x.ts')
        const importGraph = new Map([['test/a.test.ts', ['gen/x.ts']]])
        const test = defineTask({ name: 'test', run, inputFiles: ['test/**'], granularity: 'related' })
        const generate = defineTask({ name: 'generate', run, outputFiles: ['gen/**'] })
        const plan = await planRun({ root, tasks: [test, generate], importGraph })
        expect(namesOf(plan)).toEqual(['generate', 'test'])
        expect(plannedOf(plan, 'test').runsAfter).toEqual([
          { before: 'generate', after: 'test', kind: 'writesWhatItReads', file: 'gen/x.ts' },
        ])
        expect(namesOf(await planRun({ root, tasks: [test, generate] }))).toEqual(['test', 'generate'])
      })

      it('should order nothing for globs that name no file in a folder that is there, or none of the other', async () => {
        write('gen/other.md')
        const reader = defineTask({ name: 'reader', run, inputFiles: ['gen/*.txt', 'src/**', '!src/a.ts'] })
        const writer = defineTask({ name: 'writer', run, outputFiles: ['gen/*.txt', 'src/a.ts'] })
        expect(namesOf(await planRun({ root, tasks: [reader, writer] }))).toEqual(['reader', 'writer'])
      })

      it('should order nothing for a task that edits its own files in place', async () => {
        const fix = defineTask({ name: 'fix', run, inputFiles: ['src/**'], outputFiles: ['src/**'] })
        const plan = await planRun({ root, tasks: [fix] })
        expect(plan.refusals).toEqual([])
        expect(plannedOf(plan, 'fix').runsAfter).toEqual([])
      })

      it('should let a declared order stand, in either direction', async () => {
        const eslintFix = defineTask({ name: 'eslint-fix', run, inputFiles: ['src/**'], outputFiles: ['src/**'] })
        const prettierFix = defineTask({
          name: 'prettier-fix',
          run,
          dependsOn: [eslintFix],
          inputFiles: ['src/**'],
          outputFiles: ['src/**'],
        })
        const plan = await planRun({ root, tasks: [prettierFix] })
        expect(plan.refusals).toEqual([])
        expect(namesOf(plan)).toEqual(['eslint-fix', 'prettier-fix'])
        expect(plannedOf(plan, 'prettier-fix').runsAfter).toEqual([
          { before: 'eslint-fix', after: 'prettier-fix', kind: 'dependsOn' },
        ])
      })

      it('should let an order declared through others stand', async () => {
        const reader = defineTask({ name: 'reader', run, inputFiles: ['dist/**'] })
        const middle = defineTask({ name: 'middle', run, dependsOn: [reader] })
        const writer = defineTask({ name: 'writer', run, dependsOn: [middle], outputFiles: ['dist/**'] })
        const plan = await planRun({ root, tasks: [writer] })
        expect(namesOf(plan)).toEqual(['reader', 'middle', 'writer'])
        expect(plannedOf(plan, 'reader').runsAfter).toEqual([])
      })

      it('should run two tasks that each write what the other reads, with no declared order, as they are named, and warn of the first', async () => {
        const a = defineTask({ name: 'a', run, inputFiles: ['src/a.ts'], outputFiles: ['src/b.ts'] })
        const b = defineTask({ name: 'b', run, inputFiles: ['src/b.ts'], outputFiles: ['src/a.ts'] })
        const plan = await planRun({ root, tasks: [a, b] })
        expect(plan.refusals).toEqual([])
        expect(namesOf(plan)).toEqual(['a', 'b'])
        expect(plannedOf(plan, 'b').runsAfter).toEqual([
          { before: 'a', after: 'b', kind: 'writesEachOther', file: 'src/b.ts' },
        ])
        expect(plan.notes).toEqual([
          { kind: 'mayRunAgain', task: 'a', writer: 'b', file: 'src/a.ts' },
          { kind: 'runsBeforeWriters', task: 'a', writers: ['b'], file: 'src/a.ts' },
        ])
      })

      describe('two tasks that each write what the other reads', () => {
        /** `gen/xy.txt` is the file that x writes and y reads. */
        const taskOf = (name: string, reads: string[], writes: string[], more: Partial<TaskOptions> = {}) => {
          write(...writes)
          return defineTask({
            name,
            run,
            inputFiles: reads.length > 0 ? reads : undefined,
            outputFiles: writes.length > 0 ? writes : undefined,
            ...more,
          })
        }
        const runsAfterOf = (plan: Plan, name: string) => {
          return plannedOf(plan, name).runsAfter
        }

        it('should put first the one that the other edges put first, against the order they are named in', async () => {
          const b = taskOf('b', ['gen/ab.txt'], ['gen/ba.txt'])
          const c = taskOf('c', [], ['gen/ca.txt'], { dependsOn: [b] })
          const a = taskOf('a', ['gen/ba.txt', 'gen/ca.txt'], ['gen/ab.txt'])
          const plan = await planRun({ root, tasks: [a, c] })
          expect(plan.refusals).toEqual([])
          expect(namesOf(plan)).toEqual(['b', 'c', 'a'])
          expect(runsAfterOf(plan, 'a')).toEqual([
            { before: 'b', after: 'a', kind: 'writesEachOther', file: 'gen/ba.txt' },
            { before: 'c', after: 'a', kind: 'writesWhatItReads', file: 'gen/ca.txt' },
          ])
        })

        it('should put first the one that a one-way writer edge puts first, through others', async () => {
          const a = taskOf('a', ['gen/ba.txt', 'gen/ca.txt'], ['gen/ab.txt'])
          const b = taskOf('b', ['gen/ab.txt'], ['gen/ba.txt', 'gen/bc.txt'])
          const c = taskOf('c', ['gen/bc.txt'], ['gen/ca.txt'])
          const plan = await planRun({ root, tasks: [a, b, c] })
          expect(plan.refusals).toEqual([])
          expect(namesOf(plan)).toEqual(['b', 'c', 'a'])
          expect(runsAfterOf(plan, 'a')).toEqual([
            { before: 'b', after: 'a', kind: 'writesEachOther', file: 'gen/ba.txt' },
            { before: 'c', after: 'a', kind: 'writesWhatItReads', file: 'gen/ca.txt' },
          ])
        })

        describe('with a teardown', () => {
          const ownerOfStop = (stop: Task) => {
            return taskOf('owner', [], ['gen/ox.txt'], { teardown: [stop] })
          }

          it('should turn a pair the other way where the order named makes a cycle through a teardown', async () => {
            // Named first, x would come before y, and so before the teardown of owner, which has to wait for ty
            const stop = defineTask({ name: 'stop', run })
            const stopY = defineTask({ name: 'stop-y', run, dependsOn: [stop] })
            const x = taskOf('x', ['gen/yx.txt', 'gen/ox.txt'], ['gen/xy.txt'])
            const y = taskOf('y', ['gen/xy.txt'], ['gen/yx.txt'], { teardown: [stopY] })
            const plan = await planRun({ root, tasks: [x, y, ownerOfStop(stop)] })
            expect(plan.refusals).toEqual([])
            expect(namesOf(plan).indexOf('y')).toBeLessThan(namesOf(plan).indexOf('x'))
            expect(runsAfterOf(plan, 'x')).toContainEqual({
              before: 'y',
              after: 'x',
              kind: 'writesEachOther',
              file: 'gen/yx.txt',
            })
          })

          it('should refuse a cycle that is left either way, naming the link of the pair', async () => {
            const stop = defineTask({ name: 'stop', run })
            const x = taskOf('x', ['gen/yx.txt', 'gen/zx.txt'], ['gen/xy.txt'])
            const y = taskOf('y', ['gen/xy.txt'], ['gen/yx.txt'], { teardown: [stop] })
            const z = taskOf('z', [], ['gen/zx.txt'], { dependsOn: [stop] })
            const plan = await planRun({ root, tasks: [x, y, z] })
            expect(plan.refusals).toEqual([
              'a cycle: x -> y -> stop -> z -> x (y reads gen/xy.txt, which x writes, and each writes what the other reads; ' +
                'stop is a teardown of y; z depends on stop; x reads gen/zx.txt, which z writes)',
            ])
          })

          it('should put a teardown after the second of a pair whose first comes after its task', async () => {
            const stop = defineTask({ name: 'stop', run })
            const x = taskOf('x', ['gen/yx.txt', 'gen/ox.txt'], ['gen/xy.txt'])
            const y = taskOf('y', ['gen/xy.txt'], ['gen/yx.txt'])
            const plan = await planRun({ root, tasks: [x, y, ownerOfStop(stop)] })
            expect(namesOf(plan)).toEqual(['owner', 'x', 'y', 'stop'])
            expect(runsAfterOf(plan, 'stop')).toEqual([
              { before: 'owner', after: 'stop', kind: 'teardown', teardownOf: 'owner' },
              { before: 'x', after: 'stop', kind: 'teardown', teardownOf: 'owner' },
              { before: 'y', after: 'stop', kind: 'teardown', teardownOf: 'owner' },
            ])
          })
        })

        it('should let the order of one pair count for the next', async () => {
          // a before b as named, so b before c would close a cycle with what c writes for a: c goes before b
          const a = taskOf('a', ['gen/ba.txt', 'gen/ca.txt'], ['gen/ab.txt'])
          const b = taskOf('b', ['gen/ab.txt', 'gen/cb.txt'], ['gen/ba.txt', 'gen/bc.txt'])
          const c = taskOf('c', ['gen/bc.txt'], ['gen/cb.txt', 'gen/ca.txt'])
          const plan = await planRun({ root, tasks: [a, b, c] })
          expect(plan.refusals).toEqual([])
          expect(namesOf(plan)).toEqual(['c', 'a', 'b'])
          expect(runsAfterOf(plan, 'b')).toEqual([
            { before: 'c', after: 'b', kind: 'writesEachOther', file: 'gen/cb.txt' },
            { before: 'a', after: 'b', kind: 'writesEachOther', file: 'gen/ab.txt' },
          ])
        })

        it('should warn once for a task put before several, naming them as they are named, with a file of the first', async () => {
          const a = taskOf('a', ['gen/ba.txt', 'gen/ca.txt'], ['gen/ab.txt', 'gen/ac.txt'])
          const c = taskOf('c', ['gen/ac.txt'], ['gen/ca.txt'])
          const b = taskOf('b', ['gen/ab.txt'], ['gen/ba.txt'])
          const plan = await planRun({ root, tasks: [a, c, b] })
          expect(namesOf(plan)).toEqual(['a', 'c', 'b'])
          expect(
            plan.notes.filter(({ kind }) => {
              return kind === 'runsBeforeWriters'
            })
          ).toEqual([{ kind: 'runsBeforeWriters', task: 'a', writers: ['c', 'b'], file: 'gen/ca.txt' }])
        })

        it('should note that the first of a pair, and what comes before the second, may run again', async () => {
          const before = taskOf('before', ['gen/bb.txt'], [])
          const a = taskOf('a', ['gen/ba.txt'], ['gen/ab.txt'], { dependsOn: [before] })
          const b = taskOf('b', ['gen/ab.txt'], ['gen/ba.txt', 'gen/bb.txt'], { dependsOn: [before] })
          const plan = await planRun({ root, tasks: [a, b] })
          expect(namesOf(plan)).toEqual(['before', 'a', 'b'])
          expect(
            plan.notes.filter(({ kind }) => {
              return kind === 'mayRunAgain'
            })
          ).toEqual([
            { kind: 'mayRunAgain', task: 'a', writer: 'b', file: 'gen/ba.txt' },
            { kind: 'mayRunAgain', task: 'before', writer: 'b', file: 'gen/bb.txt' },
          ])
        })
      })
    })

    describe('after', () => {
      const a = () => {
        return defineTask({ name: 'a', run, inputFiles: ['src/a.ts'], outputFiles: ['src/b.ts'] })
      }

      it('should put the task after one in the run, and bring none into the run', async () => {
        const first = defineTask({ name: 'first', run })
        const second = defineTask({ name: 'second', run, after: [first] })
        const both = await planRun({ root, tasks: [second, first] })
        expect(namesOf(both)).toEqual(['first', 'second'])
        expect(plannedOf(both, 'second').runsAfter).toEqual([{ before: 'first', after: 'second', kind: 'after' }])
        expect(namesOf(await planRun({ root, tasks: [second] }))).toEqual(['second'])
      })

      it('should order two tasks that each write what the other reads, directly and through dependsOn', async () => {
        const first = a()
        const direct = defineTask({
          name: 'b',
          run,
          after: [first],
          inputFiles: ['src/b.ts'],
          outputFiles: ['src/a.ts'],
        })
        const plan = await planRun({ root, tasks: [direct, first] })
        expect(plan.refusals).toEqual([])
        expect(namesOf(plan)).toEqual(['a', 'b'])
        expect(plannedOf(plan, 'b').runsAfter).toEqual([{ before: 'a', after: 'b', kind: 'after' }])

        const middle = defineTask({ name: 'middle', run, dependsOn: [first] })
        const chained = defineTask({
          name: 'b',
          run,
          after: [middle],
          inputFiles: ['src/b.ts'],
          outputFiles: ['src/a.ts'],
        })
        const throughChain = await planRun({ root, tasks: [chained, middle] })
        expect(throughChain.refusals).toEqual([])
        expect(namesOf(throughChain)).toEqual(['a', 'middle', 'b'])
      })

      it('should pair them by what they write when the task named in after is not in the run', async () => {
        const first = a()
        const other = defineTask({ name: 'other', run })
        const b = defineTask({
          name: 'b',
          run,
          after: [other],
          inputFiles: ['src/b.ts'],
          outputFiles: ['src/a.ts'],
        })
        const plan = await planRun({ root, tasks: [first, b] })
        expect(plan.refusals).toEqual([])
        expect(plannedOf(plan, 'b').runsAfter).toEqual([
          { before: 'a', after: 'b', kind: 'writesEachOther', file: 'src/b.ts' },
        ])
      })

      it('should put a teardown after a task that comes after its task through after', async () => {
        const stop = defineTask({ name: 'stop', run })
        const server = defineTask({ name: 'server', run, teardown: [stop] })
        const client = defineTask({ name: 'client', run, after: [server] })
        const plan = await planRun({ root, tasks: [client, server] })
        expect(namesOf(plan)).toEqual(['server', 'client', 'stop'])
        expect(
          plannedOf(plan, 'stop').runsAfter.map(({ before }) => {
            return before
          })
        ).toEqual(['server', 'client'])
      })

      it('should refuse a cycle through after, naming the link', async () => {
        const stop = defineTask({ name: 'stop', run })
        const server = defineTask({ name: 'server', run, teardown: [stop] })
        const test = defineTask({ name: 'test', run, dependsOn: [server], after: [stop] })
        expect((await planRun({ root, tasks: [test] })).refusals).toEqual([
          'a cycle: test -> stop -> test (stop is a teardown of server, which test depends on; test runs after stop)',
        ])
      })
    })

    describe('fixable', () => {
      const first = () => {
        return defineTask({ name: 'first', run })
      }

      it('should put a task after one of its fixable.after in the run only when fixing, and bring none in', async () => {
        const before = first()
        const fixer = defineTask({ name: 'fixer', run, fixable: { after: [before] } })
        const fixing = await planRun({ root, tasks: [fixer, before], isFix: true })
        expect(namesOf(fixing)).toEqual(['first', 'fixer'])
        expect(plannedOf(fixing, 'fixer').runsAfter).toEqual([{ before: 'first', after: 'fixer', kind: 'after' }])
        expect(namesOf(await planRun({ root, tasks: [fixer], isFix: true }))).toEqual(['fixer'])
        expect(namesOf(await planRun({ root, tasks: [fixer, before] }))).toEqual(['fixer', 'first'])
      })

      it('should count its fixable.outputFiles as written only when fixing', async () => {
        const reader = defineTask({ name: 'reader', run, inputFiles: ['src/b.ts'] })
        const fixer = defineTask({
          name: 'fixer',
          run,
          inputFiles: ['src/a.ts'],
          fixable: { outputFiles: ['src/**'] },
        })
        const fixing = await planRun({ root, tasks: [reader, fixer], isFix: true })
        expect(plannedOf(fixing, 'reader').runsAfter).toEqual([
          { before: 'fixer', after: 'reader', kind: 'writesWhatItReads', file: 'src/b.ts' },
        ])
        expect(namesOf(await planRun({ root, tasks: [reader, fixer] }))).toEqual(['reader', 'fixer'])
      })

      it('should pair two that each write what the other reads only when fixing, unless fixable.after orders them', async () => {
        const a = defineTask({ name: 'a', run, inputFiles: ['src/a.ts'], outputFiles: ['src/b.ts'] })
        const b = (after: Task[]) => {
          return defineTask({
            name: 'b',
            run,
            inputFiles: ['src/b.ts'],
            fixable: { outputFiles: ['src/a.ts'], after },
          })
        }
        const kindsOfB = (plan: Plan) => {
          return plannedOf(plan, 'b').runsAfter.map(({ kind }) => {
            return kind
          })
        }
        expect(kindsOfB(await planRun({ root, tasks: [a, b([])], isFix: true }))).toEqual(['writesEachOther'])
        expect(kindsOfB(await planRun({ root, tasks: [a, b([])] }))).toEqual(['writesWhatItReads'])
        const ordered = await planRun({ root, tasks: [b([a]), a], isFix: true })
        expect(ordered.refusals).toEqual([])
        expect(namesOf(ordered)).toEqual(['a', 'b'])
      })

      it('should note a glob that matches no file where only fixable.outputFiles may write, unless fixing', async () => {
        const fixer = defineTask({ name: 'fixer', run, fixable: { outputFiles: ['gen/**'] } })
        const reader = defineTask({ name: 'reader', run, inputFiles: ['gen/x.txt'] })
        expect((await planRun({ root, tasks: [fixer, reader], isFix: true })).notes).toEqual([])
        expect((await planRun({ root, tasks: [fixer, reader] })).notes).toEqual([
          { kind: 'matchesNoFile', task: 'reader', option: 'inputFiles', glob: 'gen/x.txt' },
        ])
      })
    })

    describe('cycles', () => {
      it('should refuse a cycle of what the tasks write and read, naming its links', async () => {
        write('c.txt')
        const a = defineTask({ name: 'a', run, inputFiles: ['src/a.ts'], outputFiles: ['src/b.ts'] })
        const b = defineTask({ name: 'b', run, inputFiles: ['src/b.ts'], outputFiles: ['c.txt'] })
        const c = defineTask({ name: 'c', run, inputFiles: ['c.txt'], outputFiles: ['src/a.ts'] })
        const plan = await planRun({ root, tasks: [a, b, c] })
        expect(plan.refusals).toEqual([
          'a cycle: a -> b -> c -> a (b reads src/b.ts, which a writes; c reads c.txt, which b writes; a reads src/a.ts, which c writes)',
        ])
        expect(plan.tasks).toEqual([])
      })

      it('should refuse a task that is a teardown and comes before what it tears down', async () => {
        const stop = defineTask({ name: 'stop', run })
        const server = defineTask({ name: 'server', run, teardown: [stop] })
        const test = defineTask({ name: 'test', run, dependsOn: [server, stop] })
        expect((await planRun({ root, tasks: [test] })).refusals).toEqual([
          'a cycle: test -> stop -> test (stop is a teardown of server, which test depends on; test depends on stop)',
        ])
      })

      it('should name a teardown link to the task that names it plainly', async () => {
        const stop = defineTask({ name: 'stop', run, outputFiles: ['src/a.ts'] })
        const reader = defineTask({ name: 'reader', run, inputFiles: ['src/a.ts'], outputFiles: ['dist/a.js'] })
        const server = defineTask({ name: 'server', run, inputFiles: ['dist/**'], teardown: [stop] })
        expect((await planRun({ root, tasks: [server, reader] })).refusals).toEqual([
          'a cycle: server -> stop -> reader -> server (stop is a teardown of server; reader reads src/a.ts, which stop writes; server reads dist/a.js, which reader writes)',
        ])
      })

      it('should take a teardown as a declared order: what it writes and the task reads orders nothing', async () => {
        const stop = defineTask({ name: 'stop', run, outputFiles: ['src/a.ts'] })
        const server = defineTask({ name: 'server', run, inputFiles: ['src/**'], teardown: [stop] })
        const plan = await planRun({ root, tasks: [server] })
        expect(plan.refusals).toEqual([])
        expect(namesOf(plan)).toEqual(['server', 'stop'])
      })
    })
  })

  describe('emptyBeforeRun', () => {
    it('should give the folders to empty of the tasks named for the run, from the root, each once', async () => {
      const pulled = defineTask({ name: 'pulled', run, emptyBeforeRun: ['pulled'] })
      const a = defineTask({
        name: 'a',
        run,
        dependsOn: [pulled],
        emptyBeforeRun: ['.cache', './.dist/coverage/'],
      })
      const b = defineTask({ name: 'b', run, emptyBeforeRun: [upath.join(root, '.cache')] })
      expect((await planRun({ root, tasks: [a, b] })).foldersToEmpty).toEqual(['.cache', '.dist/coverage'])
    })

    it.each([['..'], ['../x'], ['.'], ['./']])(
      'should refuse the folder %j, which is not inside the root',
      async (folder) => {
        const task = defineTask({ name: 'a', run, emptyBeforeRun: ['ok', folder] })
        expect((await planRun({ root, tasks: [task] })).refusals).toEqual([
          `a: emptyBeforeRun names ${folder}, which is not inside the root`,
        ])
      }
    )

    it('should refuse an absolute folder outside the root', async () => {
      const outside = upath.resolve(root, '../elsewhere')
      const task = defineTask({ name: 'a', run, emptyBeforeRun: [outside] })
      expect((await planRun({ root, tasks: [task] })).refusals).toEqual([
        `a: emptyBeforeRun names ${outside}, which is not inside the root`,
      ])
    })

    it('should decide as if the folders were emptied: their files are gone, and so is a record inside them', async () => {
      const build = defineTask({ name: 'build', run, inputFiles: ['src/**'], outputFiles: ['dist/**'] })
      writeTaskRecord(upath.join(root, '.cache/tasks/record.json'), {
        passed: { build: { ...(await hashTaskFiles(build, { root })), passedAtMs: 1 } },
      })
      expect(plannedOf(await planRun({ root, tasks: [build] }), 'build').decision.kind).toBe('skip')

      const emptyDist = defineTask({ name: 'empty-dist', run, emptyBeforeRun: ['dist'] })
      expect(plannedOf(await planRun({ root, tasks: [build, emptyDist] }), 'build').decision.reason).toBe(
        'output file dist/a.js is gone'
      )
      const emptyCache = defineTask({ name: 'empty-cache', run, emptyBeforeRun: ['.cache'] })
      expect(plannedOf(await planRun({ root, tasks: [build, emptyCache] }), 'build').decision.reason).toBe(
        'no pass recorded'
      )
    })
  })

  describe('what each task would do', () => {
    it('should decide from the record, the selection and whether the run is forced', async () => {
      const lint = defineTask({ name: 'lint', run, inputFiles: ['src/**'], granularity: 'file' })
      const recordFile = 'record.json'
      writeTaskRecord(upath.join(root, recordFile), {
        passed: { lint: { ...(await hashTaskFiles(lint, { root })), passedAtMs: 1 } },
      })
      write('src/c.ts')
      const decisionOf = async (options: { selection?: string[]; isForced?: boolean }) => {
        return plannedOf(await planRun({ root, tasks: [lint], recordFile, ...options }), 'lint').decision
      }

      expect(await decisionOf({})).toMatchObject({ kind: 'run', files: ['src/c.ts'] })
      expect(await decisionOf({ selection: ['src/a.ts'] })).toMatchObject({ kind: 'skip' })
      expect(await decisionOf({ isForced: true, selection: ['src/a.ts'] })).toMatchObject({
        kind: 'run',
        reason: 'forced',
        files: ['src/a.ts'],
      })
    })

    it("should decide a 'related' task with the import graph, as if its imports were emptied too", async () => {
      write('lib/x.ts', 'lib/y.ts')
      const importGraph = new Map([
        ['src/a.ts', ['lib/x.ts', 'dist/a.js']],
        ['src/b.ts', ['lib/y.ts']],
      ])
      const test = defineTask({ name: 'test', run, inputFiles: ['src/**'], granularity: 'related' })
      await recordPass(test, importGraph)
      const decisionOf = async (tasks: Task[]) => {
        return plannedOf(await planRun({ root, tasks, importGraph }), 'test').decision
      }
      expect(await decisionOf([test])).toMatchObject({ kind: 'skip' })
      // src/a.ts imports dist/a.js, which is in a folder to empty
      const emptyDist = defineTask({ name: 'empty-dist', run, emptyBeforeRun: ['dist'] })
      expect(await decisionOf([test, emptyDist])).toMatchObject({ files: ['src/a.ts'] })
      fs.writeFileSync(upath.join(root, 'lib/y.ts'), 'changed')
      expect(await decisionOf([test])).toMatchObject({
        reason: '1 file changed or import a change',
        files: ['src/b.ts'],
      })
    })

    it("should run a 'related' task on an input file that no longer imports a file", async () => {
      write('lib/x.ts')
      const test = defineTask({ name: 'test', run, inputFiles: ['src/a.ts'], granularity: 'related' })
      await recordPass(test, new Map([['src/a.ts', ['lib/x.ts']]]))
      const decision = plannedOf(await planRun({ root, tasks: [test], importGraph: new Map() }), 'test').decision
      expect(decision).toMatchObject({ kind: 'run', files: ['src/a.ts'] })
    })

    it('should hash with the cache it is given', async () => {
      const lint = defineTask({ name: 'lint', run, inputFiles: ['src/a.ts'], granularity: 'file' })
      const hashCache = new Map<string, Promise<string | undefined>>()
      await planRun({ root, tasks: [lint], hashCache })
      expect([...hashCache.keys()]).toEqual([upath.join(root, 'src/a.ts')])
    })

    it('should use the ignore list of the run', async () => {
      const lint = defineTask({ name: 'lint', run, inputFiles: ['**/*.ts'], granularity: 'file' })
      const plan = await planRun({ root, tasks: [lint], ignore: ['src/b.ts'] })
      expect(plannedOf(plan, 'lint').decision).toMatchObject({ files: ['src/a.ts'] })
    })

    it('should never skip a teardown', async () => {
      const stop = defineTask({ name: 'stop', run, inputFiles: ['src/**'] })
      const server = defineTask({ name: 'server', run, teardown: [stop] })
      writeTaskRecord(upath.join(root, '.cache/tasks/record.json'), {
        passed: { stop: { ...(await hashTaskFiles(stop, { root })), passedAtMs: 1 } },
      })
      expect(plannedOf(await planRun({ root, tasks: [server] }), 'stop').decision.reason).toBe(
        'a teardown: never skipped'
      )
    })

    it('should give the root and the options of the run', async () => {
      const plan = await planRun({
        root: root.replaceAll('/', '\\'),
        tasks: [],
        selection: ['src'],
        isForced: true,
        isFix: true,
      })
      expect((await planRun({ root, tasks: [], importGraph: new Map() })).hasImportGraph).toBe(true)
      expect(plan).toEqual({
        root,
        selection: ['src'],
        isForced: true,
        isFix: true,
        toolArgs: [],
        hasImportGraph: false,
        foldersToEmpty: [],
        refusals: [],
        notes: [],
        tasks: [],
      })
    })
  })

  describe('tool arguments', () => {
    const lint = defineTask({
      name: 'lint',
      run,
      inputFiles: ['src/**'],
      granularity: 'file',
      takesToolArgs: true,
    })
    const other = defineTask({ name: 'other', run })

    it('should go to one task named, which takes them: else the run is refused', async () => {
      const refusalsOf = async (tasks: Task[], toolArgs: string[]) => {
        return (await planRun({ root, tasks, toolArgs })).refusals
      }
      expect(await refusalsOf([lint, other], ['-x'])).toEqual([
        'name one task to give tool arguments to: 2 are named',
      ])
      expect(await refusalsOf([other], ['-x'])).toEqual(['other starts no tool: it takes no tool arguments'])
      expect(await refusalsOf([lint, other], [])).toEqual([])
    })

    it('should run the task given them whatever the record says, decide the others as ever, and give them', async () => {
      const install = defineTask({ name: 'install', run, inputFiles: ['config.json'] })
      const lintAfterInstall = defineTask({
        name: 'lint',
        run,
        dependsOn: [install],
        inputFiles: ['src/**'],
        granularity: 'file',
        takesToolArgs: true,
      })
      const passed = { passedAtMs: 1 }
      writeTaskRecord(upath.join(root, '.cache/tasks/record.json'), {
        passed: {
          install: { ...(await hashTaskFiles(install, { root })), ...passed },
          lint: { ...(await hashTaskFiles(lintAfterInstall, { root })), ...passed },
        },
      })
      const without = await planRun({ root, tasks: [lintAfterInstall], selection: ['src/a.ts'] })
      expect(plannedOf(without, 'lint').decision).toMatchObject({ kind: 'skip' })
      const plan = await planRun({ root, tasks: [lintAfterInstall], selection: ['src/a.ts'], toolArgs: ['-x'] })
      expect(plan.toolArgs).toEqual(['-x'])
      expect(plannedOf(plan, 'install').decision).toMatchObject({ kind: 'skip' })
      expect(plannedOf(plan, 'lint').decision).toMatchObject({
        kind: 'run',
        reason: 'given arguments for its tool',
        files: ['src/a.ts'],
      })
    })
  })

  describe('the selection', () => {
    it('should refuse a selection glob that matches no file, naming it', async () => {
      const lint = defineTask({ name: 'lint', run, inputFiles: ['src/**'], granularity: 'file' })
      const plan = await planRun({ root, tasks: [lint], selection: ['src/a.ts', 'srx/**', '!dist'] })
      expect(plan.refusals).toEqual(['the selection glob srx/** matches no file'])
    })

    it('should take a selection glob that matches a folder only', async () => {
      const lint = defineTask({ name: 'lint', run, inputFiles: ['src/**'], granularity: 'file' })
      expect((await planRun({ root, tasks: [lint], selection: ['s*'] })).refusals).toEqual([])
    })
  })

  describe('notes', () => {
    it('should note an input or config glob that matches no file, and not refuse the run', async () => {
      const lint = defineTask({
        name: 'lint',
        run,
        inputFiles: ['src/**/*.tx', 'src/**', '!src/b.ts'],
        configFiles: ['.lintrc'],
        outputFiles: ['out/**'],
      })
      const plan = await planRun({ root, tasks: [lint] })
      expect(plan.refusals).toEqual([])
      expect(plan.notes).toEqual([
        { kind: 'matchesNoFile', task: 'lint', option: 'inputFiles', glob: 'src/**/*.tx' },
        { kind: 'matchesNoFile', task: 'lint', option: 'configFiles', glob: '.lintrc' },
      ])
    })

    it('should not note a glob that names a file a task of the run may write', async () => {
      const generate = defineTask({ name: 'generate', run, outputFiles: ['gen/x'] })
      const read = defineTask({ name: 'read', run, dependsOn: [generate], inputFiles: ['gen/x'] })
      expect((await planRun({ root, tasks: [read] })).notes).toEqual([])

      const coverage = defineTask({ name: 'test-coverage', run, outputFiles: ['.dist/coverage/**'] })
      const readme = defineTask({
        name: 'build-readme',
        run,
        dependsOn: [coverage],
        configFiles: ['.dist/coverage/coverage-summary.json'],
      })
      expect((await planRun({ root, tasks: [readme] })).notes).toEqual([])

      // An output glob at the root may write any file
      const anywhere = defineTask({ name: 'anywhere', run, outputFiles: ['**/*.json'] })
      const reader = defineTask({ name: 'reader', run, inputFiles: ['gen/y.json'] })
      expect((await planRun({ root, tasks: [anywhere, reader] })).notes).toEqual([])
    })

    it('should note a task that reads what one declared after it may write: it may run again', async () => {
      const lint = defineTask({ name: 'lint', run, inputFiles: ['src/**'], fixable: { outputFiles: ['src/**'] } })
      const check = defineTask({ name: 'check', run, inputFiles: ['config.json'] })
      const fmt = defineTask({ name: 'fmt', run, fixable: { outputFiles: ['src/**'], after: [lint, check] } })
      expect((await planRun({ root, tasks: [fmt, lint, check], isFix: true })).notes).toEqual([
        { kind: 'mayRunAgain', task: 'lint', writer: 'fmt', file: 'src/a.ts' },
      ])
      expect((await planRun({ root, tasks: [fmt, lint, check] })).notes).toEqual([])
    })
  })

  describe('a writer of files that are not there yet', () => {
    it("should put it before a reader whose globs could match under its output's folder, when that is not there", async () => {
      const reader = defineTask({ name: 'reader', run, inputFiles: ['gen/**'], granularity: 'file' })
      const one = defineTask({ name: 'one', run, outputFiles: ['gen/one/**'] })
      const two = defineTask({ name: 'two', run, outputFiles: ['gen/two.txt'] })
      const other = defineTask({ name: 'other', run, outputFiles: ['out/**'] })
      const plan = await planRun({ root, tasks: [reader, one, two, other] })
      expect(namesOf(plan)).toEqual(['one', 'two', 'other', 'reader'])
      expect(plannedOf(plan, 'reader').runsAfter).toEqual([
        { before: 'one', after: 'reader', kind: 'writesWhatItReads', file: 'gen/one/**' },
        { before: 'two', after: 'reader', kind: 'writesWhatItReads', file: 'gen/two.txt' },
      ])
    })

    it('should do so when the folder is there and empty, and not when it has files', async () => {
      fs.mkdirSync(upath.join(root, 'gen'))
      const reader = defineTask({ name: 'reader', run, inputFiles: ['gen/*.txt'], granularity: 'file' })
      const writer = defineTask({ name: 'writer', run, outputFiles: ['gen/x.txt'] })
      expect(namesOf(await planRun({ root, tasks: [reader, writer] }))).toEqual(['writer', 'reader'])
      write('gen/other.md')
      expect(namesOf(await planRun({ root, tasks: [reader, writer] }))).toEqual(['reader', 'writer'])
    })

    it('should not put it before a reader that leaves out the folder it writes in', async () => {
      // As a linter of every .js file that leaves out what a build writes: it cannot read the report that is written
      const reader = defineTask({ name: 'reader', run, inputFiles: ['**/*.js', '!gen/**', '!out'] })
      const report = defineTask({ name: 'report', run, outputFiles: ['gen/report/**'] })
      const build = defineTask({ name: 'build', run, outputFiles: ['out/main.js'] })
      const plan = await planRun({ root, tasks: [reader, report, build] })
      expect(namesOf(plan)).toEqual(['reader', 'report', 'build'])
      expect(plannedOf(plan, 'reader').runsAfter).toEqual([])
      // A glob that leaves out only some of the files of the folder leaves the order: the others could be read
      const some = defineTask({ name: 'some', run, inputFiles: ['**/*.js', '!gen/report/*.min.js', '!other/**'] })
      expect(namesOf(await planRun({ root, tasks: [some, report] }))).toEqual(['report', 'some'])
    })

    it('should order nothing for an output glob at the root, or one outside it', async () => {
      const reader = defineTask({ name: 'reader', run, inputFiles: ['**/*.txt'] })
      const writer = defineTask({ name: 'writer', run, outputFiles: ['**/*.txt', '../gen/**', '!x'] })
      expect(namesOf(await planRun({ root, tasks: [reader, writer] }))).toEqual(['reader', 'writer'])
    })
  })

  describe('case and the form of paths', () => {
    it.runIf(isCaseInsensitiveFs)(
      'should put a writer before a reader whose globs differ from its output only in case',
      async () => {
        write('docs/a.md')
        const reader = defineTask({ name: 'reader', run, inputFiles: ['docs/**'], granularity: 'file' })
        const writer = defineTask({ name: 'writer', run, outputFiles: ['Docs/**'] })
        expect(namesOf(await planRun({ root, tasks: [reader, writer] }))).toEqual(['writer', 'reader'])
      }
    )

    it('should follow an import graph given in another form: backslashes, absolute paths, another case', async () => {
      write('lib/x.ts')
      const test = defineTask({ name: 'test', run, inputFiles: ['src/a.ts'], granularity: 'related' })
      const absolute = upath.join(root, 'lib/x.ts').replaceAll('/', '\\')
      const importGraph = new Map([
        [
          isCaseInsensitiveFs ? 'SRC\\A.ts' : 'src\\a.ts',
          [isCaseInsensitiveFs ? absolute.toUpperCase() : absolute],
        ],
      ])
      await recordPass(test, new Map([['src/a.ts', ['lib/x.ts']]]))
      const decision = plannedOf(await planRun({ root, tasks: [test], importGraph }), 'test').decision
      expect(decision).toMatchObject({ kind: 'skip' })
    })
  })
})
