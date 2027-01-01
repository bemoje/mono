import type { RecordingContext } from '../../src/commands/recordingContext'
import type { RunGit } from '../../src/git/runGit'
import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { directoryOfHandle } from '../../src/works/workNames'
import { expect } from 'vitest'
import { it } from 'vitest'
import { vi } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { readEvents } from '../../src/database/eventsTable'
import { TreeChangedError } from '../../src/commands/gatePassed'
import { finishGate } from '../../src/commands/gatePassed'
import { gatePassedLine } from '../../src/commands/gatePassed'
import { gatherStatus } from '../../src/status/gatherStatus'
import { initGitRepo } from '../helpers/gitRepo'
import { recordGatePassed } from '../../src/commands/gatePassed'
import { newEvent } from '../helpers/fixtures'
import { runGit } from '../../src/git/runGit'
import { useTempRepo } from '../helpers/tempRepo'
import { writeEvents } from '../helpers/tempRepo'
import { writeFileIn } from '../helpers/tempRepo'
import { writeWorkingTree } from '../../src/git/workingTree'

// The tests make real git repositories, and each git is a process of its own: a busy machine takes seconds for them
vi.setConfig({ testTimeout: 30_000 })

/** A gate that changed nothing while it checked. */
function untouched(gate: string, run: RunGit, directory: string) {
  return { gate, checkedTree: writeWorkingTree(directory, run) }
}

describe(recordGatePassed.name, () => {
  const repo = useTempRepo()
  const contextOf = (): RecordingContext => {
    return { mainCheckout: repo.path, events: [], by: 'lead' }
  }

  it('should record gate-passed of the gate with the tree, the sha of HEAD, and the branch unless HEAD is detached', () => {
    const { run, git } = initGitRepo(repo.path)
    const [head, tree] = [git('rev-parse', 'HEAD'), git('rev-parse', 'HEAD^{tree}')]
    const event = recordGatePassed(contextOf(), untouched('prepush', run, repo.path), run)
    expect(event).toMatchObject({ type: 'gate-passed', by: 'lead', gate: 'prepush', head, tree, branch: 'dev' })
    git('switch', '--quiet', '--detach')
    const detached = recordGatePassed(contextOf(), untouched('precommit', run, repo.path), run)
    expect(detached).toMatchObject({ gate: 'precommit', head, tree })
    expect(detached).not.toHaveProperty('branch')
    expect(readEvents(repo.path)).toEqual([event, detached])
    expect(gatePassedLine(event)).toBe(`gate passed: prepush on tree ${tree.slice(0, 7)}`)
  })

  it('should throw for a word that is no gate, and when git cannot say the tree', () => {
    const { run } = initGitRepo(repo.path)
    expect(() => {
      return recordGatePassed(contextOf(), untouched('ci', run, repo.path), run)
    }).toThrow(/gate/)
    const checked = untouched('prepush', run, repo.path)
    expect(() => {
      return recordGatePassed(contextOf(), checked, (args, cwd, env) => {
        if (args[0] === 'write-tree') {
          throw new Error('fatal: error building trees')
        }
        return run(args, cwd, env)
      })
    }).toThrow('error building trees')
    expect(readEvents(repo.path)).toEqual([])
  })

  it.each([
    [
      'changed',
      'M\ta.txt',
      (directory: string) => {
        return fs.writeFileSync(path.join(directory, 'a.txt'), 'two\n')
      },
    ],
    [
      'added',
      'A\tnew.txt',
      (directory: string) => {
        return fs.writeFileSync(path.join(directory, 'new.txt'), 'new\n')
      },
    ],
    [
      'removed',
      'D\ta.txt',
      (directory: string) => {
        return fs.rmSync(path.join(directory, 'a.txt'))
      },
    ],
  ])('should refuse the pass and name a file %s since the checks began', async (_how, line, edit) => {
    const { run } = initGitRepo(repo.path)
    const checked = untouched('precommit', run, repo.path)
    edit(repo.path)
    // Recorded once for both checks: a second try runs all its git again
    const record = (async () => {
      return recordGatePassed(contextOf(), checked, run)
    })()
    await expect(record).rejects.toThrow(TreeChangedError)
    await expect(record).rejects.toThrow(`Changed:\n${line}`)
    expect(readEvents(repo.path)).toEqual([])
  })
})

describe(finishGate.name, () => {
  const repo = useTempRepo()
  const contextOf = (): RecordingContext => {
    return { mainCheckout: repo.path, events: [], by: 'lead' }
  }

  afterEach(() => {
    vi.restoreAllMocks()
  })

  /** What it ends with and prints for a gate whose checks began on `checkedTree`. */
  const finish = (checkedTree: string, run: RunGit) => {
    const printed = vi.spyOn(console, 'log').mockImplementation(() => {})
    const warned = vi.spyOn(console, 'error').mockImplementation(() => {})
    const code = finishGate({ gate: 'precommit', checkedTree }, contextOf, run)
    return { code, printed: printed.mock.calls.join('\n'), warned: warned.mock.calls.join('\n') }
  }

  it('should end with 0 and the line of the pass for a tree that did not change', () => {
    const { run } = initGitRepo(repo.path)
    const { code, printed } = finish(writeWorkingTree(repo.path, run), run)
    expect(code).toBe(0)
    expect(printed).toMatch(/^gate passed: precommit on tree [0-9a-f]+$/)
  })

  it('should end with 1 for a tree that changed', () => {
    const { run, write } = initGitRepo(repo.path)
    const checkedTree = writeWorkingTree(repo.path, run)
    write('a.txt', 'two\n')
    expect(finish(checkedTree, run)).toMatchObject({
      code: 1,
      printed: '',
      warned: expect.stringContaining('a.txt'),
    })
  })

  it('should end with 0 and say that the pass is not recorded when the tree before the checks is not known', () => {
    const { run } = initGitRepo(repo.path)
    expect(finish('', run)).toMatchObject({ code: 0, warned: expect.stringContaining('is not recorded') })
    expect(readEvents(repo.path)).toEqual([])
  })
})

describe(writeWorkingTree.name, () => {
  const repo = useTempRepo()

  /** The tree `writeWorkingTree` gives in `directory`, then the one a commit of all there is makes; the index and files the same between. */
  const treesIn = (directory: string) => {
    const indexAndFiles = () => {
      return [runGit(['ls-files', '--stage'], directory), runGit(['status', '--porcelain'], directory)]
    }
    const before = indexAndFiles()
    const taken = writeWorkingTree(directory)
    expect(indexAndFiles()).toEqual(before)
    runGit(['add', '--all'], directory)
    return [taken, runGit(['write-tree'], directory).trim()]
  }

  it('should give the tree a commit of all there is makes, and leave the index and the files as they were', () => {
    const { git, write, commit } = initGitRepo(repo.path)
    write('gone.txt', 'gone\n')
    write('run.sh', 'run\n')
    git('add', '--all')
    git('update-index', '--chmod=+x', 'run.sh')
    commit()
    write('a.txt', 'staged\n')
    git('add', 'a.txt')
    write('a.txt', 'staged, then changed\n')
    write('new.txt', 'new\n')
    write('ignored.log', 'ignored\n')
    git('rm', '--quiet', '--cached', 'gone.txt')
    fs.rmSync(path.join(repo.path, 'gone.txt'))
    const [taken, committed] = treesIn(repo.path)
    expect(taken).toBe(committed)
    expect(git('ls-tree', '--name-only', taken!).split('\n')).toEqual(['.gitignore', 'a.txt', 'new.txt', 'run.sh'])
    expect(git('show', `${taken}:a.txt`)).toBe('staged, then changed')
  })

  it('should hold a change of the same size and time as what the index has, as git itself sees it', () => {
    const { git, write } = initGitRepo(repo.path)
    const [file, index] = [path.join(repo.path, 'a.txt'), path.join(repo.path, '.git', 'index')]
    const second = 1_700_000_000
    write('a.txt', 'two\n')
    fs.utimesSync(file, second, second)
    git('add', '--all')
    write('a.txt', 'six\n')
    fs.utimesSync(file, second, second)
    fs.utimesSync(index, second, second)
    expect(git('show', `${writeWorkingTree(repo.path)}:a.txt`)).toBe('six')
  })

  it('should give the tree of the worktree it is asked in, from a directory below its root too', () => {
    const { git } = initGitRepo(repo.path)
    const worktree = path.join(repo.path, '.work', 'wt')
    git('worktree', 'add', '--quiet', worktree, '-b', 'other')
    fs.mkdirSync(path.join(worktree, 'sub'))
    fs.writeFileSync(path.join(worktree, 'sub', 'b.txt'), 'b\n')
    fs.writeFileSync(path.join(worktree, 'a.txt'), 'other\n')
    const fromBelow = writeWorkingTree(path.join(worktree, 'sub'))
    const [taken, committed] = treesIn(worktree)
    expect([fromBelow, taken]).toEqual([committed, committed])
    expect(git('status', '--porcelain')).toBe('')
  })
})

describe('what a gate pass is for, in a real repository', () => {
  const repo = useTempRepo()
  const [TASK, WORK] = ['t-1-fix', 'w-1-site']
  const SPEC =
    '### Subtask 1: A (build, opus)\n### Subtask 2: B (review, opus)\n### Subtask 3: C (gate: yarn prepush)'

  /** A repository with an open task and an open work, and what a gate and the status do in it. */
  const startRepo = () => {
    const { run, ...repository } = initGitRepo(repo.path)
    const anHourAgo = new Date(Date.now() - 3_600_000).toISOString()
    const [work] = writeEvents(
      repo.path,
      anHourAgo,
      newEvent('work-opened', { work: WORK, title: 'site' }),
      newEvent('task-opened', { task: TASK, title: 'fix' })
    )
    writeFileIn(repo.path, `${directoryOfHandle(work!.at, WORK)}/spec.md`, SPEC)
    const statusNow = () => {
      return gatherStatus(repo.path, { run, laws: [] })
    }
    return {
      ...repository,
      passGate: () => {
        const context: RecordingContext = { mainCheckout: repo.path, events: [], by: 'lead' }
        recordGatePassed(context, untouched('prepush', run, repo.path), run)
      },
      isTaskGated: () => {
        return statusNow().tasks[0]!.closeRefusal === undefined
      },
      isWorkGated: () => {
        return statusNow().works[0]!.stage.kind === 'ready-to-land'
      },
    }
  }

  /** The same, on the branch of the work, its build and its review committed. */
  const startOnBranch = () => {
    const started = startRepo()
    started.git('switch', '--quiet', '-c', WORK)
    started.write('b.txt', 'work\n')
    started.commit(`Work: ${WORK}`, 'Subtask: 1')
    started.commit(`Work: ${WORK}`, 'Subtask: 2')
    return started
  }

  /** Puts a commit on `dev`, and goes back to the branch of the work. */
  const commitOnDev = ({ git, write, commit }: ReturnType<typeof startRepo>) => {
    git('switch', '--quiet', 'dev')
    write('dev.txt', 'dev\n')
    commit()
    git('switch', '--quiet', WORK)
  }

  it('should be for the commit made of the tree it ran on, not for one with a further edit', () => {
    const { write, commit, passGate, isTaskGated } = startRepo()
    write('a.txt', 'two\n')
    write('new.txt', 'new\n')
    passGate()
    commit(`Task: ${TASK}`)
    expect(isTaskGated()).toBe(true)
    write('a.txt', 'three\n')
    passGate()
    write('a.txt', 'four\n')
    commit(`Task: ${TASK}`)
    expect(isTaskGated()).toBe(false)
  })

  it('should not be for a commit made with no gate after a gate on its clean parent', () => {
    const { write, commit, passGate, isTaskGated } = startRepo()
    passGate()
    write('a.txt', 'two\n')
    commit(`Task: ${TASK}`)
    expect(isTaskGated()).toBe(false)
  })

  it('should be for a task when what the gate rewrote is committed after it, naming nothing', () => {
    const { write, commit, passGate, isTaskGated } = startRepo()
    write('a.txt', 'two\n')
    commit(`Task: ${TASK}`)
    write('a.txt', 'two, rewritten\n')
    passGate()
    expect(isTaskGated()).toBe(false)
    commit()
    expect(isTaskGated()).toBe(true)
  })

  it('should be for a commit on what a fast-forward pull left only when it ran after the pull', () => {
    const { git, write, commit, passGate, isTaskGated } = startRepo()
    git('switch', '--quiet', '-c', 'origin-dev')
    write('pulled.txt', 'pulled\n')
    commit()
    git('switch', '--quiet', 'dev')
    write('a.txt', 'two\n')
    passGate()
    git('merge', '--quiet', '--ff-only', 'origin-dev')
    commit(`Task: ${TASK}`)
    expect(isTaskGated()).toBe(false)
    write('a.txt', 'three\n')
    passGate()
    commit(`Task: ${TASK}`)
    expect(isTaskGated()).toBe(true)
  })

  it('should not be for a merge made after it, and be for one it ran on, committed or not', () => {
    const started = startOnBranch()
    const { git, passGate, isWorkGated } = started
    passGate()
    expect(isWorkGated()).toBe(true)
    commitOnDev(started)
    git('merge', '--quiet', '--no-commit', 'dev')
    expect(isWorkGated()).toBe(true)
    git('commit', '--no-edit')
    expect(isWorkGated()).toBe(false)
    passGate()
    expect(isWorkGated()).toBe(true)
  })

  it('should be for the merge commit made of a merge it ran on while that was staged', () => {
    const started = startOnBranch()
    commitOnDev(started)
    started.git('merge', '--quiet', '--no-commit', 'dev')
    started.passGate()
    started.git('commit', '--no-edit')
    expect(started.isWorkGated()).toBe(true)
  })

  it('should be for the tip of the branch of a work that does not name it, also once merged and the branch removed', () => {
    const { git, write, commit, passGate, isWorkGated } = startOnBranch()
    write('b.txt', 'more\n')
    commit()
    expect(isWorkGated()).toBe(false)
    passGate()
    expect(isWorkGated()).toBe(true)
    git('switch', '--quiet', 'dev')
    git('merge', '--quiet', '--no-ff', '-m', `Merge pull request #1 from o/${WORK}`, WORK)
    git('branch', '-D', WORK)
    expect(isWorkGated()).toBe(true)
  })

  it('should not be for a tip committed after it, also once merged and the branch removed', () => {
    const { git, write, commit, passGate, isWorkGated } = startOnBranch()
    passGate()
    write('b.txt', 'more\n')
    commit()
    expect(isWorkGated()).toBe(false)
    git('switch', '--quiet', 'dev')
    git('merge', '--quiet', '--no-ff', '-m', `Merge pull request #1 from o/${WORK}`, WORK)
    git('branch', '-D', WORK)
    expect(isWorkGated()).toBe(false)
  })
})
