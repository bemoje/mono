import type { ReadGit } from '../../src/git/readGit'
import { PAGE_OPENED_AT } from '../helpers/pageSeed'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { gitSaying } from '../helpers/fixtures'
import { it } from 'vitest'
import { newEvent } from '../helpers/fixtures'
import { openSeededWork } from '../helpers/pageSeed'
import { pageHow } from '../helpers/pageSeed'
import { saveAgentStep } from '../../src/database/liveTable'
import { useTempRepo } from '../helpers/tempRepo'
import { workFacts } from '../../src/server/workFacts'
import { writeEvents } from '../helpers/tempRepo'

const repo = useTempRepo()

/** The sha `gitSaying` gives its first commit. */
const SHA = '01'.repeat(20)

const logged = gitSaying([{ subject: 'feat: build it', body: 'Work: w-1-front\nSubtask: 1' }])

// The origin has that commit
const readGit: ReadGit = async (args, cwd) => {
  return args.includes('--remotes=origin') ? `${SHA}\n` : logged(args, cwd)
}

/** The page of a work or task that is there. */
async function pageOf(name: string) {
  const answer = await workFacts(repo.path, name, pageHow(readGit))
  if (!answer.isFound) {
    throw new Error(`${name} has no page`)
  }
  return answer.work
}

describe(workFacts.name, () => {
  it('should give the subtasks with their agents and commits', async () => {
    openSeededWork(
      repo.path,
      'w-1-front',
      '1: Build (build, sonnet)',
      '2: Review (review, opus)',
      '3: Prepush (gate: yarn prepush)'
    )
    const agent = (id: string, role: string) => {
      return newEvent('agent-joined', { work: 'w-1-front', agent: id, role })
    }
    writeEvents(repo.path, PAGE_OPENED_AT, agent('a1', 'subtask-1'), agent('a2', 'subtask-2'), agent('a3', 'plan'))
    writeEvents(
      repo.path,
      PAGE_OPENED_AT,
      newEvent('agent-reported', { work: 'w-1-front', agent: 'a1', did: 'Built' })
    )
    const before = '2026-12-13T11:58:00.000Z'
    saveAgentStep(repo.path, 'a2', { isStart: true, call: 'c1', what: 'Read: a.ts', at: before })
    saveAgentStep(repo.path, 'a2', {
      isStart: true,
      call: 'c2',
      what: 'Bash: Review',
      at: '2026-12-13T11:59:00.000Z',
    })

    const { subtasks, otherAgents, commits } = await pageOf('w-1')

    const commit = { sha: SHA, subject: 'feat: build it', url: `https://github.com/o/r/commit/${SHA}` }
    expect(commits).toMatchObject([commit])
    expect(subtasks).toMatchObject([
      { n: 1, state: 'done', commits: [commit], agents: [{ id: 'a1', state: 'reported', model: 'sonnet' }] },
      {
        n: 2,
        state: 'now',
        commits: [],
        agents: [
          {
            id: 'a2',
            state: 'running',
            now: { step: { what: 'Bash: Review' } },
            before: [{ what: 'Read: a.ts' }],
          },
        ],
      },
      { n: 3, kind: 'gate', state: 'todo', commits: [], agents: [] },
    ])
    expect(otherAgents).toMatchObject([{ id: 'a3', role: 'plan', state: 'ended', before: [] }])
  })

  it('should have a page for a task and a closed work, and find no unknown name', async () => {
    openSeededWork(repo.path, 'w-1-front', '1: Build (build, sonnet)')
    writeEvents(
      repo.path,
      PAGE_OPENED_AT,
      newEvent('task-opened', { task: 't-2-fix', title: 'Fix' }),
      newEvent('work-closed', { work: 'w-1-front', outcome: 'done' })
    )

    expect(await pageOf('t-2')).toMatchObject({
      kind: 'task',
      handle: 't-2-fix',
      isAt: { at: 'task' },
      subtasks: [],
    })
    expect(await pageOf('w-1-front')).toMatchObject({ name: 'w-1', isAt: { at: 'end', outcome: 'done' } })
    for (const unknown of ['w-9', 't-1', 'front']) {
      await expect(workFacts(repo.path, unknown, pageHow(readGit)), unknown).resolves.toEqual({ isFound: false })
    }
  })
})
