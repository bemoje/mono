// The tasks of the gates against the repo as it is: their globs, a plan of all, the gate scripts, and what git ignores
// @reads **/*

import { GATE_TASKS } from '../lib/gateTasks'
import type { ImportGraph } from '@bemoje/tasks/ImportGraph'
import type { Plan } from '@bemoje/tasks/Plan'
import type { Task } from '@bemoje/tasks/Task'
import { beforeAll } from 'vitest'
import { createImportGraph } from '../lib/createImportGraph'
import { describe } from 'vitest'
import { expandGlobs } from '@bemoje/tasks/expandGlobs'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { globSync } from 'glob'
import { it } from 'vitest'
import { loadRepoGlobs } from '../lib/repoGlobs'
import { planRun } from '@bemoje/tasks/planRun'
import { repoGlobsOf } from '../lib/repoGlobs'
import { runProgramSync } from '@bemoje/run/runProgramSync'
import upath from 'upath'

const GATES = ['precommit', 'prepush', 'prepublish'] as const
type Gate = (typeof GATES)[number]
const FOUR_TOOLS = ['eslint', 'prettier', 'knip', 'typecheck'] as const
// The tasks that write files when the run has fix, in the order they run
const FIXERS_IN_ORDER = ['missing-dependencies', 'readme', 'eslint', 'prettier']

const taskName = (task: Task) => {
  return task.name
}

const gateScripts = () => {
  const { scripts } = fs.readJsonSync(upath.join(getRepoRootDirpath(), 'package.json')) as {
    scripts: Record<string, string>
  }
  return scripts
}

/** The words of `yarn dk run ...` of a gate that name a task. */
const gateTaskNames = (gate: Gate): string[] => {
  const run = /yarn dk run ([^&]*)/.exec(gateScripts()[gate])![1]
  return run.split(/\s+/).filter((word) => {
    return word !== '' && !word.startsWith('--')
  })
}

/** Every task that a task of the plan comes after, however far back. */
const comesAfterAll = (plan: Plan, name: string): string[] => {
  const found = new Set<string>()
  const queue = [name]
  while (queue.length > 0) {
    const current = queue.pop()
    const planned = plan.tasks.find(({ task }) => {
      return task.name === current
    })
    for (const { before } of planned?.runsAfter ?? []) {
      if (!found.has(before)) {
        found.add(before)
        queue.push(before)
      }
    }
  }
  return [...found]
}

/**
 * The tasks folder as a whole, against the repo as it is: this test reads the files of the repo while it runs, so it
 * sees a change to the repo only when it runs.
 */
describe('GATE_TASKS', () => {
  const root = getRepoRootDirpath()
  // The globs of the tasks are made from the repo when a run starts
  beforeAll(() => {
    return loadRepoGlobs(root)
  })
  const byName = (name: string) => {
    return GATE_TASKS.find((task) => {
      return task.name === name
    })!
  }
  const globsOf = (task: Task, key: 'inputFiles' | 'configFiles' | 'outputFiles') => {
    const value = task[key]
    return typeof value === 'function' ? value({ root }) : (value ?? [])
  }

  it('should hold the task of each file of src/tasks, exported under the name of its file, and no other', async () => {
    const files = globSync('apps/devkit/src/tasks/*.ts', { cwd: root, posix: true, ignore: '**/*.test.ts' }).sort()
    const fromFiles: Task[] = []
    for (const file of files) {
      const name = upath.basename(file, '.ts')
      // Every file of the folder, found on disk, to see that gateTasks.ts names each: gateTasks.ts imports them by a
      // string, so the import graph has them through it, and this test with them
      // eslint-disable-next-line no-restricted-syntax
      const module = (await import(/* @vite-ignore */ upath.join(root, file))) as Record<string, Task>
      expect(Object.keys(module), file).toEqual([name])
      expect(module[name].name, file).toBe(
        name.replaceAll(/[A-Z]/g, (char) => {
          return `-${char.toLowerCase()}`
        })
      )
      fromFiles.push(module[name])
    }
    expect(new Set(fromFiles)).toEqual(new Set(GATE_TASKS))
    expect(fromFiles.length).toBe(GATE_TASKS.length)
  })

  it('should give each task a name of its own and a summary', () => {
    expect(
      new Set(
        GATE_TASKS.map(({ name }) => {
          return name
        })
      ).size
    ).toBe(GATE_TASKS.length)
    for (const task of GATE_TASKS) {
      expect(task.summary, task.name).toMatch(/\S/)
    }
  })

  it('should have every glob of every task name a file of the repo, or a file that a task creates', async () => {
    for (const task of GATE_TASKS) {
      for (const key of ['inputFiles', 'configFiles', 'outputFiles'] as const) {
        for (const glob of globsOf(task, key).filter((one) => {
          return !one.startsWith('!')
        })) {
          if (repoGlobsOf(root).createdByTasks.includes(glob)) {
            continue
          }
          expect((await expandGlobs([glob], { root })).length, `${task.name} ${key} ${glob}`).toBeGreaterThan(0)
        }
      }
    }
  }, 60_000)

  it('should leave what single tests read to their @reads lines: the test task runs only those again, the coverage run all', () => {
    const { testReads, tests, gitIgnored } = repoGlobsOf(root)
    const declared = [...new Set(Object.values(testReads).flat())].filter((glob) => {
      return !gitIgnored.includes(glob)
    })
    expect(declared.length).toBeGreaterThan(10)
    for (const glob of declared.filter((one) => {
      return !tests.config.includes(one)
    })) {
      expect(globsOf(byName('test'), 'configFiles'), glob).not.toContain(glob)
    }
    const coverage = byName('coverage')
    for (const glob of declared) {
      expect([...globsOf(coverage, 'configFiles'), ...globsOf(coverage, 'inputFiles')], glob).toContain(glob)
    }
  })

  describe('planned on the repo as it is', () => {
    let importGraph: ImportGraph
    beforeAll(async () => {
      importGraph = await createImportGraph(root)
    }, 60_000)

    it.each([true, false])(
      'should plan every task with no refusal, fix %s',
      async (isFix) => {
        const plan = await planRun({ root, tasks: [...GATE_TASKS], importGraph, isForced: true, isFix })
        expect(plan.refusals).toEqual([])
        expect(
          plan.tasks
            .map(({ task }) => {
              return task.name
            })
            .sort()
        ).toEqual(
          GATE_TASKS.map(({ name }) => {
            return name
          }).sort()
        )
      },
      60_000
    )

    it('should run Prettier with fix after the other fixers and ESLint, so that none of them writes a file after it', async () => {
      const plan = await planRun({ root, tasks: [...GATE_TASKS], importGraph, isFix: true })
      const names = plan.tasks.map(({ task }) => {
        return task.name
      })
      const fixers = ['missing-dependencies', 'readme', 'eslint']
      for (const fixer of fixers) {
        expect(names.indexOf(fixer), fixer).toBeLessThan(names.indexOf('prettier'))
      }
    }, 60_000)

    const plannedGate = async (gate: Gate, isFix: boolean) => {
      const names = gateTaskNames(gate)
      const tasks = GATE_TASKS.filter((task) => {
        return names.includes(task.name)
      })
      expect(tasks.map(taskName).sort(), gate).toEqual([...names].sort())
      return planRun({ root, tasks, importGraph, isForced: true, isFix })
    }

    it.each(GATES)(
      'should start no task that reads source files before every fixer of %s is done, with fix',
      async (gate) => {
        const plan = await plannedGate(gate, true)
        expect(plan.refusals).toEqual([])
        const inRun = plan.tasks.map(({ task }) => {
          return task.name
        })
        const fixers = FIXERS_IN_ORDER.filter((name) => {
          return inRun.includes(name)
        })
        const readers = inRun.filter((name) => {
          return !FIXERS_IN_ORDER.includes(name)
        })
        for (const reader of readers) {
          const before = comesAfterAll(plan, reader)
          for (const fixer of fixers) {
            expect(before, `${reader} after ${fixer}`).toContain(fixer)
            expect(inRun.indexOf(fixer), `${reader} after ${fixer}`).toBeLessThan(inRun.indexOf(reader))
          }
        }
      },
      60_000
    )

    it.each(GATES)(
      'should run the fixers of %s one after the other, in their order, with fix',
      async (gate) => {
        const plan = await plannedGate(gate, true)
        const fixers = FIXERS_IN_ORDER.filter((name) => {
          return plan.tasks.some(({ task }) => {
            return task.name === name
          })
        })
        for (const [index, fixer] of fixers.entries()) {
          expect(comesAfterAll(plan, fixer), fixer).toEqual(expect.arrayContaining(fixers.slice(0, index)))
        }
      },
      60_000
    )

    it.each(GATES)(
      'should run typecheck and knip after eslint and prettier in %s, also without fix',
      async (gate) => {
        const plan = await plannedGate(gate, false)
        expect(plan.refusals).toEqual([])
        for (const reader of ['typecheck', 'knip'].filter((name) => {
          return gateTaskNames(gate).includes(name)
        })) {
          const before = comesAfterAll(plan, reader)
          for (const name of ['eslint', 'prettier'].filter((one) => {
            return gateTaskNames(gate).includes(one)
          })) {
            expect(before, `${reader} after ${name}`).toContain(name)
          }
        }
      },
      60_000
    )

    it('should keep the output files of eslint and prettier, so that test and coverage wait for what they write with fix', async () => {
      const plan = await planRun({ root, tasks: [...GATE_TASKS], importGraph, isForced: true, isFix: true })
      for (const reader of ['test', 'coverage']) {
        expect(comesAfterAll(plan, reader), reader).toEqual(expect.arrayContaining(['eslint', 'prettier']))
      }
      for (const name of ['eslint', 'prettier']) {
        const outputFiles = byName(name).fixable!.outputFiles as (context: { root: string }) => string[]
        expect(outputFiles({ root }).length, name).toBeGreaterThan(0)
      }
    }, 60_000)

    it.each(FOUR_TOOLS)(
      'should run %s on the whole repo when nothing changed',
      async (name) => {
        const plan = await planRun({ root, tasks: [byName(name)], importGraph, isFix: false })
        const planned = plan.tasks.find(({ task }) => {
          return task.name === name
        })
        expect(planned!.decision).toMatchObject({ kind: 'run', scope: 'everything' })
      },
      60_000
    )
  })

  it.each(FOUR_TOOLS)('should leave the files that %s works on to the tool and its cache', (name) => {
    const task = byName(name)
    expect(task.inputFiles).toBeUndefined()
    expect(task.configFiles).toBeUndefined()
  })

  it('should have no task named install, and none that comes after one', () => {
    const names = GATE_TASKS.map(taskName)
    expect(names).not.toContain('install')
    expect(fs.existsSync(upath.join(root, 'apps/devkit/src/tasks/install.ts'))).toBe(false)
    for (const task of GATE_TASKS) {
      for (const other of [...(task.dependsOn ?? []), ...(task.after ?? []), ...(task.fixable?.after ?? [])]) {
        expect(other.name, task.name).not.toBe('install')
      }
    }
    for (const gate of GATES) {
      expect(gateTaskNames(gate), gate).not.toContain('install')
    }
  })
})

describe('the gates of the root package.json', () => {
  it('should be precommit, prepush and prepublish, run todo-tests in the last two, and record the pass of each after its run', () => {
    const scripts = gateScripts()
    expect(
      Object.keys(scripts).filter((name) => {
        return ['precommit', 'prepush', 'prepublish', 'ci'].includes(name)
      })
    ).toEqual(['precommit', 'prepush', 'prepublish'])
    const withTodoTests = GATES.filter((gate) => {
      return gateTaskNames(gate).includes('todo-tests')
    })
    expect(withTodoTests).toEqual(['prepush', 'prepublish'])
    for (const gate of GATES) {
      expect(scripts[gate].endsWith(`&& yarn work gate-passed ${gate}`), gate).toBe(true)
    }
  })

  it('should call no task that GATE_TASKS does not hold', () => {
    const known = GATE_TASKS.map(taskName)
    for (const gate of GATES) {
      for (const name of gateTaskNames(gate)) {
        expect(known, `${gate} ${name}`).toContain(name)
      }
    }
  })
})
