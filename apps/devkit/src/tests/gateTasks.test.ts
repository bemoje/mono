// The tasks of the gates against the repo as it is: their globs, a plan of all, the gate scripts, and what git ignores
// @reads **/*

import { GATE_TASKS } from '../lib/gateTasks'
import type { ImportGraph } from '@bemoje/tasks/ImportGraph'
import type { Task } from '@bemoje/tasks/Task'
import type { TaskFilesNow } from '@bemoje/tasks/TaskFilesNow'
import type { TaskRecordEntry } from '@bemoje/tasks/TaskRecordEntry'
import { beforeAll } from 'vitest'
import { createImportGraph } from '../lib/createImportGraph'
import { decideTask } from '@bemoje/tasks/decideTask'
import { describe } from 'vitest'
import { entryAfterPass } from '@bemoje/tasks/entryAfterPass'
import { expandGlobs } from '@bemoje/tasks/expandGlobs'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { globSync } from 'glob'
import { hashTaskFiles } from '@bemoje/tasks/hashTaskFiles'
import { it } from 'vitest'
import { loadRepoGlobs } from '../lib/repoGlobs'
import { planRun } from '@bemoje/tasks/planRun'
import { repoGlobsOf } from '../lib/repoGlobs'
import { runProgramSync } from '@bemoje/run/runProgramSync'
import upath from 'upath'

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
          // What tsc takes in is read from the tsconfig files as they are written: tsc does not mind a glob there that
          // names nothing
          const { createdByTasks, typescript } = repoGlobsOf(root)
          if (createdByTasks.includes(glob) || (key === 'inputFiles' && typescript.files.includes(glob))) {
            continue
          }
          expect((await expandGlobs([glob], { root })).length, `${task.name} ${key} ${glob}`).toBeGreaterThan(0)
        }
      }
    }
  }, 60_000)

  it('should have each gate script of package.json run tasks that exist, each once', () => {
    const { scripts } = fs.readJsonSync(upath.join(root, 'package.json')) as { scripts: Record<string, string> }
    const names = GATE_TASKS.map(({ name }) => {
      return name
    })
    for (const gate of ['precommit', 'prepush', 'prepublish', 'ci']) {
      // After the run, a gate records its pass: `&& yarn work gate-passed <gate>`
      const words = scripts[gate].split(' && ')[0].split(' ')
      expect(words.slice(0, 3), gate).toEqual(['yarn', 'dk', 'run'])
      const tasks = words.slice(3).filter((word) => {
        return !word.startsWith('--')
      })
      expect(new Set(tasks).size, gate).toBe(tasks.length)
      for (const task of tasks) {
        expect(names, `${gate} runs ${task}`).toContain(task)
      }
    }
  })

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

  it('should typecheck as tsc finds files: its ** enters no folder and takes no file whose name begins with a dot', async () => {
    const globs = globsOf(byName('typecheck'), 'inputFiles')
    const files = await expandGlobs(globs, { root })
    expect(
      files.filter((file) => {
        return file.split('/').some((segment) => {
          return segment.startsWith('.')
        })
      })
    ).toEqual([])
    expect(globs).toEqual(expect.arrayContaining(['!**/.*', '!**/.*/**']))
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
      const fixers = [
        'install',
        'empty-files',
        'dash-chars',
        'index-ts',
        'missing-dependencies',
        'readme',
        'eslint',
      ]
      for (const fixer of fixers) {
        expect(names.indexOf(fixer), fixer).toBeLessThan(names.indexOf('prettier'))
      }
    }, 60_000)

    // eslint.config.ts imports the plugin of the repo from its source, and a function of @bemoje/monorepo: a change in
    // either changes what ESLint does, and no glob of the task names them
    it('should run the ESLint task again when a file that eslint.config.ts imports changes, through others too', async () => {
      const task = byName('eslint')
      const files = await hashTaskFiles(task, { root, importGraph })
      const reached = { ...files.importedFileHashes, ...files.inputFileHashes }
      const imported = ['libs/monorepo/src/isTestFile.ts', 'libs/eslint/src/noIndexImports.ts']
      expect(importGraph.get('eslint.config.ts')).toEqual(
        expect.arrayContaining(['libs/eslint/src/bemojePlugin.ts', 'libs/monorepo/src/isTestFile.ts'])
      )
      for (const file of imported) {
        expect(reached[file], file).toBeDefined()
      }
      const decide = (now: TaskFilesNow, entry?: TaskRecordEntry) => {
        return decideTask({ task, entry, files: now, selection: [], root, isForced: !entry, importGraph })
      }
      const entry = entryAfterPass({
        task,
        decision: decide(files),
        previousEntry: undefined,
        filesAtTurn: files,
        outputFileHashesAfterRun: files.outputFileHashes,
        passedAtMs: 1,
        importGraph,
      })
      expect(decide(files, entry)).toMatchObject({ kind: 'skip', reason: 'nothing it reads changed' })
      // A change of the file, as its hash: the file on disk is left as it is
      const changed = (file: string): TaskFilesNow => {
        const key = Object.hasOwn(files.inputFileHashes, file) ? 'inputFileHashes' : 'importedFileHashes'
        return { ...files, [key]: { ...files[key], [file]: 'changed' } }
      }
      for (const file of imported) {
        expect(decide(changed(file), entry), file).toMatchObject({
          kind: 'run',
          reason: 'config file eslint.config.ts changed',
          scope: 'everything',
        })
      }
    }, 60_000)
  })

  it('should take the files of the repo that git lists, but what it ignores and what is built or installed', async () => {
    const git = (args: string[], input?: string) => {
      const result = runProgramSync('git', args, { cwd: root, input, reject: false, stripFinalNewline: false })
      return result.stdout.split('\0').filter(Boolean)
    }
    const listed = git(['ls-files', '-z', '--cached', '--others', '--exclude-standard'])
    const ignored = new Set(git(['check-ignore', '--no-index', '--stdin', '-z'], listed.join('\0')))
    const skipped = new Set(['dist', '.dist', '.yarn', 'node_modules'])
    const expected = listed
      .filter((file) => {
        return (
          !ignored.has(file) &&
          !file.split('/').some((segment) => {
            return skipped.has(segment)
          })
        )
      })
      .filter((file) => {
        return fs.statSync(upath.join(root, file), { throwIfNoEntry: false })?.isFile()
      })
      .sort()
    expect(await expandGlobs(globsOf(byName('dash-chars'), 'inputFiles'), { root })).toEqual(expected)
  }, 60_000)
})

describe('the gates of the root package.json', () => {
  it('should run todo-tests in prepush, prepublish and ci and not in precommit, and record the pass of each gate but ci after its run', () => {
    const { scripts } = fs.readJsonSync(upath.join(getRepoRootDirpath(), 'package.json')) as {
      scripts: Record<string, string>
    }
    const gates = ['precommit', 'prepush', 'prepublish', 'ci']
    const withTodoTests = gates.filter((gate) => {
      return scripts[gate].split(/\s+/).includes('todo-tests')
    })
    expect(withTodoTests).toEqual(['prepush', 'prepublish', 'ci'])
    for (const gate of ['precommit', 'prepush', 'prepublish']) {
      expect(scripts[gate].endsWith(`&& yarn work gate-passed ${gate}`), gate).toBe(true)
    }
    expect(scripts.ci).not.toContain('gate-passed')
  })
})
