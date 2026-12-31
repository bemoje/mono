import type { ReadGit } from '../../src/git/readGit'
import type { RunGit } from '../../src/git/runGit'
import type { WorkOrTask } from '../../src/works/workOrTask'
import { PAGE_NOW } from '../helpers/pageSeed'
import { PAGE_OPENED_AT } from '../helpers/pageSeed'
import { describe } from 'vitest'
import { directoryOfHandle } from '../../src/works/workNames'
import { expect } from 'vitest'
import { gitSaying } from '../helpers/fixtures'
import { initGitRepo } from '../helpers/gitRepo'
import { it } from 'vitest'
import { keptStatus } from '../../src/server/keptReads'
import { keptWorktreeFiles } from '../../src/server/keptReads'
import { newEvent } from '../helpers/fixtures'
import { onTestFinished } from 'vitest'
import { openSeededWork } from '../helpers/pageSeed'
import { pageMemory } from '../../src/server/pageMemory'
import { readGitBy } from '../../src/git/readGit'
import { runGit } from '../../src/git/runGit'
import { saveAgentStep } from '../../src/database/liveTable'
import { useTempRepo } from '../helpers/tempRepo'
import { vi } from 'vitest'
import { worktreePathOf } from '../../src/git/worktrees'
import { writeEvents } from '../helpers/tempRepo'
import { writeFileIn } from '../helpers/tempRepo'

const repo = useTempRepo()
const HANDLE = 'w-1-front'
// Node watches a whole directory itself on these only; elsewhere the files are read each time
const IS_TREE_WATCHABLE = process.platform === 'win32' || process.platform === 'darwin'
// Generous: what is waited for is the notice itself, however busy the machine
const NOTICE_WITHIN_MS = 20_000

/** A memory closed with the test, which counts the notices of its watched directories, and a git that counts. */
function memoryAndCountedGit(run: RunGit) {
  const notices = vi.fn()
  const memory = pageMemory(notices)
  onTestFinished(memory.close)
  const asked = vi.fn()
  const ask = readGitBy(run)
  const readGit: ReadGit = (args, cwd) => {
    asked()
    return ask(args, cwd)
  }
  // Whether git was asked anything while `read` ran
  const isAskedBy = async (read: () => Promise<unknown>) => {
    const before = asked.mock.calls.length
    await read()
    return asked.mock.calls.length > before
  }
  return { how: { run, readGit, memory }, notices, isAskedBy }
}

describe(keptStatus.name, () => {
  it('should gather what stands again after an event, a moved branch and an edited paper, and read the agents each time', async () => {
    writeFileIn(repo.path, '.git/HEAD', 'ref: refs/heads/dev\n')
    openSeededWork(repo.path, HANDLE, '1: Build (build, sonnet)')
    writeEvents(
      repo.path,
      '2026-12-13T11:50:00Z',
      newEvent('agent-joined', { work: HANDLE, agent: 'a1', role: 'agent' })
    )
    const { how, isAskedBy } = memoryAndCountedGit(gitSaying())
    const clock = {
      now: PAGE_NOW,
      isAlive: () => {
        return true
      },
    }
    const gather = () => {
      return keptStatus(repo.path, { ...how, ...clock, laws: [] })
    }
    expect(await isAskedBy(gather)).toBe(true)
    expect(await isAskedBy(gather)).toBe(false)

    saveAgentStep(repo.path, 'a1', {
      isStart: true,
      call: 'c1',
      what: 'Bash: Run',
      at: '2026-12-13T11:59:00.000Z',
    })
    let step: string | undefined
    const isGatheredForStep = await isAskedBy(async () => {
      step = (await gather()).works[0]?.agents[0]?.step?.what
    })
    expect([isGatheredForStep, step]).toEqual([false, 'Bash: Run'])

    writeEvents(repo.path, PAGE_OPENED_AT, newEvent('note', { text: 'hi' }))
    expect([await isAskedBy(gather), await isAskedBy(gather)]).toEqual([true, false])
    writeFileIn(repo.path, '.git/refs/heads/dev', `${'a'.repeat(40)}\n`)
    expect([await isAskedBy(gather), await isAskedBy(gather)]).toEqual([true, false])
    writeFileIn(repo.path, `${directoryOfHandle(PAGE_OPENED_AT, HANDLE)}/spec.md`, '# Said anew, and longer\n')
    expect([await isAskedBy(gather), await isAskedBy(gather)]).toEqual([true, false])
  })

  it(
    "should read a worktree's files again after an edit, a git add, a commit and a moved dev",
    { timeout: 90_000 },
    async () => {
      const { git } = initGitRepo(repo.path)
      const worktree = worktreePathOf(repo.path, HANDLE)
      git('worktree', 'add', '--quiet', '-b', HANDLE, worktree, 'dev')
      const inWorktree = (...args: string[]) => {
        return git('-C', worktree, ...args)
      }
      const { how, notices, isAskedBy } = memoryAndCountedGit(runGit)
      // The cast holds because the files of a work are read by these three of it alone
      const work = { kind: 'work', handle: HANDLE } as WorkOrTask
      const files = async () => {
        const read = await keptWorktreeFiles(repo.path, work, how)
        return read?.map(({ path, state, isCommitted }) => {
          return `${path} ${state}${isCommitted ? ' committed' : ''}`
        })
      }
      // What a read gives, and whether git was asked for it
      const readFiles = async () => {
        let read: string[] | undefined
        const isAsked = await isAskedBy(async () => {
          read = await files()
        })
        return { read, isAsked }
      }
      expect(await readFiles()).toEqual({ read: [], isAsked: true })
      if (IS_TREE_WATCHABLE) {
        expect(await readFiles()).toEqual({ read: [], isAsked: false })
      }

      writeFileIn(worktree, 'b.txt', 'two\n')
      if (IS_TREE_WATCHABLE) {
        await vi.waitFor(
          () => {
            expect(notices).toHaveBeenCalled()
          },
          { timeout: NOTICE_WITHIN_MS, interval: 5 }
        )
      }
      expect(await readFiles()).toEqual({ read: ['b.txt added'], isAsked: true })

      inWorktree('add', '--all')
      expect(await readFiles()).toEqual({ read: ['b.txt added'], isAsked: true })

      inWorktree('commit', '--quiet', '-m', 'b')
      expect(await readFiles()).toEqual({ read: ['b.txt added committed'], isAsked: true })

      git('update-ref', 'refs/heads/dev', inWorktree('rev-parse', 'HEAD'))
      expect(await readFiles()).toEqual({ read: [], isAsked: true })
    }
  )
})
