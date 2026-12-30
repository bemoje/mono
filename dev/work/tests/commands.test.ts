import type { RunGit } from '../src/git/runGit'
import { AlreadySettledError } from '../src/events/settlement'
import type { RecordingContext } from '../src/commands/recordingContext'
import type { EventType } from '../src/events/writtenEvent'
import type { NewEvent } from '../src/events/writtenEvent'
import type { Work } from '../src/works/works'
import { closeWorkOrTask } from '../src/commands/closeCommands'
import { afterEach } from 'vitest'
import { approvalPromptLines } from '../src/commands/approvalPromptLines'
import type { Question } from '../src/events/questions'
import { describe } from 'vitest'
import { eventOfOptions } from '../src/commands/eventCommands'
import { expect } from 'vitest'
import { shownNamedBy } from '../src/commands/closeCommands'
import fs from 'node:fs'
import { folderOfHandle } from '../src/works/workNames'
import { gitSaying } from './helpers/fixtures'
import { it } from 'vitest'
import { newEvent } from './helpers/fixtures'
import { findMainCheckout } from '../src/git/mainCheckout'
import { deleteSiteRun } from '../src/database/siteRunsTable'
import { isSiteRunning } from '../src/server/isSiteRunning'
import { ownerPromptLine } from '../src/commands/ownerPromptLine'
import { saveSiteRun } from '../src/database/siteRunsTable'
import { messageOf } from './helpers/assertions'
import { openWorkFromSpec } from '../src/commands/workCommands'
import path from 'node:path'
import { readEvents } from '../src/database/eventsTable'
import { requireMayClose } from '../src/commands/closeCommands'
import { useTempRepo } from './helpers/tempRepo'
import { recordingContextIn } from '../src/commands/recordingContext'
import { vi } from 'vitest'
import { worksOf } from '../src/works/works'
import { writeEvents } from './helpers/tempRepo'
import { writeFileIn } from './helpers/tempRepo'

const repo = useTempRepo()
afterEach(() => {
  vi.restoreAllMocks()
})
const context = (by: RecordingContext['by'] = 'lead'): RecordingContext => {
  return { mainCheckout: repo.path, events: readEvents(repo.path), by }
}
const eventFromOptions = (type: EventType, opts: Record<string, unknown>, run: RunGit = gitSaying()) => {
  return eventOfOptions({ type, options: opts }, context(), run)
}
const SPEC = [
  '# site',
  '### Subtask 1: A (build, opus)',
  '### Subtask 2: B (review, opus)',
  '### Subtask 3: C (tests, sonnet)',
  '### Subtask 4: D (gate: yarn prepush)',
].join('\n')
/** Opens the work w-1-site as its opening records it, with `spec` in its folder when one is given. */
const openSite = (spec?: string): Work => {
  // there is one: the event opens it
  const work = worksOf(
    writeEvents(repo.path, '2026-12-12T10:00:00Z', newEvent('work-opened', { work: 'w-1-site', title: 'site' }))
  )[0]!
  if (spec !== undefined) {
    writeFileIn(repo.path, `${work.folder}/spec.md`, spec)
  }
  return work
}

describe(eventOfOptions.name, () => {
  it('takes the question a settled event names by its number, and a reworded one only for a question there is', () => {
    const options = ['a']
    const [asked] = writeEvents(
      repo.path,
      '2026-12-12T10:00:00Z',
      newEvent('awaiting-owner', { question: 'Q?', options }),
      newEvent('law-proposal', { change: 'new', text: 't', reason: 'r' })
    )
    expect(eventFromOptions('settled', { event: 'Q1', how: 'done' })).toMatchObject({ event: asked?.id })
    expect(messageOf(eventFromOptions, 'settled', { event: 'Q7', how: 'done' })).toContain(
      'no question has that number'
    )
    expect(eventFromOptions('question-reworded', { of: 'q1', question: 'New?' })).toMatchObject({ of: 'Q1' })
    expect(messageOf(eventFromOptions, 'question-reworded', { of: 'Q2', question: 'x' })).toContain('no question')
  })

  it('refuses a subtask-done or commit-placed of a subtask or a commit its work has not, and gives a commit by its whole sha', () => {
    openSite(SPEC)
    const run = gitSaying([
      { subject: 'a', body: 'Work: w-1-site' },
      { subject: 'b', body: 'Work: w-1-site\nSubtask: 1' },
      { subject: 'c', body: 'Work: w-1-site', parents: 2 },
    ])
    const cases: [EventType, Record<string, unknown>, string][] = [
      ['subtask-done', { subtask: 9, why: 'y' }, 'subtask 9 is no subtask of w-1-site (1, 2, 3, 4)'],
      ['subtask-done', { subtask: 1, why: 'y' }, 'done already'],
      ['subtask-done', { why: 'y' }, 'subtask-done: subtask is missing'],
      ['subtask-done', { subtask: 4, why: 'y' }, 'subtask 4 is a gate: it is done by a pass of the gate'],
      ['commit-placed', { commit: '0202020' }, 'has a Subtask: line of its own'],
      ['commit-placed', { commit: '0303030' }, 'is a merge: it is of no subtask'],
      ['commit-placed', { commit: '9999999' }, 'is no commit of w-1-site'],
      ['commit-placed', { commit: 'xyz' }, 'not a sha'],
    ]
    for (const [type, opts, message] of cases) {
      expect(messageOf(eventFromOptions, type, { work: 'w-1-site', ...opts }, run)).toContain(message)
    }
    const placed = { work: 'w-1-site', commit: '0101010', subtask: 2 }
    expect(eventFromOptions('commit-placed', placed, run)).toMatchObject({ commit: '01'.repeat(20) })
  })
})

describe(isSiteRunning.name, () => {
  const probe = (isAlive: boolean, answeringPort?: number) => {
    return {
      isAlive: () => {
        return isAlive
      },
      isListening: async (port: number) => {
        return port === answeringPort
      },
    }
  }

  it('should be running when a recorded server is alive and its port answers, also a port of its own', async () => {
    saveSiteRun(repo.path, { port: 6000, pid: 100 })
    expect(await isSiteRunning(repo.path, probe(true, 6000))).toBe(true)
  })

  it('should not be running when no server is recorded, whatever answers', async () => {
    expect(await isSiteRunning(repo.path, probe(true, 5917))).toBe(false)
  })

  it('should not be running by what a killed server left: its process gone, or its port silent', async () => {
    saveSiteRun(repo.path, { port: 5917, pid: 100 })
    expect(await isSiteRunning(repo.path, probe(false, 5917))).toBe(false)
    expect(await isSiteRunning(repo.path, probe(true))).toBe(false)
  })

  it('should forget only the server that ends, not a later one of its port', async () => {
    saveSiteRun(repo.path, { port: 5917, pid: 100 })
    saveSiteRun(repo.path, { port: 5917, pid: 200 })
    deleteSiteRun(repo.path, { port: 5917, pid: 100 })
    expect(await isSiteRunning(repo.path, probe(true, 5917))).toBe(true)
    deleteSiteRun(repo.path, { port: 5917, pid: 200 })
    expect(await isSiteRunning(repo.path, probe(true, 5917))).toBe(false)
  })
})

describe(ownerPromptLine.name, () => {
  const line = (type: Question['type'], isFirstWaiting: boolean, isSiteRunning: boolean) => {
    return ownerPromptLine({ type, q: 7, isFirstWaiting, isSiteRunning })
  }

  it('should ask the question itself while the site does not run, also when others wait', () => {
    for (const isFirstWaiting of [true, false]) {
      expect(line('awaiting-owner', isFirstWaiting, false)).toContain('--event Q7')
    }
  })

  it('should prompt only for the first question waiting while the site runs', () => {
    expect(line('awaiting-owner', true, true)).toContain('confirm they saw Q7')
    expect(line('awaiting-owner', false, true)).toBeUndefined()
  })

  it('should ask a law proposal only while the site does not run, leaving the law to the owner', () => {
    expect(line('law-proposal', false, false)).toContain("the law is the owner's to make")
    expect(line('law-proposal', true, true)).toBeUndefined()
  })
})

describe(approvalPromptLines.name, () => {
  it('should ask an owner review of an open work until it is answered or its work closed', async () => {
    openSite()
    const review = { question: 'Approved?', options: ['Yes'], work: 'w-1-site', approval: 'review' }
    const [asked] = writeEvents(repo.path, '2026-12-12T11:00:00Z', newEvent('awaiting-owner', review))
    expect(await approvalPromptLines(repo.path)).toEqual([expect.stringContaining('--event Q1')])
    const answer = { event: asked?.id, how: 'answered', answer: 'changes' }
    writeEvents(repo.path, '2026-12-12T12:00:00Z', newEvent('settled', answer))
    expect(await approvalPromptLines(repo.path)).toEqual([])
    writeEvents(repo.path, '2026-12-12T13:00:00Z', newEvent('awaiting-owner', review))
    closeWorkOrTask(context(), { name: 'w-1-site', outcome: 'given-up' })
    expect(await approvalPromptLines(repo.path)).toEqual([])
  })
})

describe(openWorkFromSpec.name, () => {
  const SPEC_FILE = '.work/specs/site.md'

  it('should open a work from a valid spec and move it to spec.md', () => {
    writeFileIn(repo.path, SPEC_FILE, SPEC)
    const work = openWorkFromSpec(context(), path.join(repo.path, SPEC_FILE))
    expect(work).toMatchObject({ handle: 'w-1-site', title: 'site' })
    expect(fs.readFileSync(path.join(repo.path, work.folder, 'spec.md'), 'utf8')).toBe(SPEC)
    expect(fs.existsSync(path.join(repo.path, SPEC_FILE))).toBe(false)
  })

  it('should read a spec that opens with a table of contents above its title', () => {
    const contents = ['- [site](#site)', '  - [Subtask 1: A (build, opus)](#subtask-1-a-build-opus)', '']
    writeFileIn(repo.path, SPEC_FILE, [...contents, SPEC].join('\n'))
    const work = openWorkFromSpec(context(), path.join(repo.path, SPEC_FILE))
    expect(work).toMatchObject({ handle: 'w-1-site', title: 'site' })
  })

  it('should refuse a spec whose definition has problems, saying each, and take no number', () => {
    writeFileIn(
      repo.path,
      SPEC_FILE,
      ['# site', '### Subtask 1: A (build, opus)', '### Subtask 3: B (tests)'].join('\n')
    )
    const message = messageOf(openWorkFromSpec, context(), path.join(repo.path, SPEC_FILE))
    expect(message).toContain('defines no work')
    expect(message.split('\n- ').length).toBeGreaterThan(2)
    writeFileIn(repo.path, SPEC_FILE, SPEC)
    expect(openWorkFromSpec(context(), path.join(repo.path, SPEC_FILE)).handle).toBe('w-1-site')
  })

  it('should take the open back when the spec cannot be moved', () => {
    writeFileIn(repo.path, SPEC_FILE, SPEC)
    vi.spyOn(Date, 'now').mockReturnValue(Date.parse('2026-12-12T10:00:00Z'))
    // A folder where the spec is to go makes the move fail
    fs.mkdirSync(path.join(repo.path, folderOfHandle('2026-12-12T10:00:00.000Z', 'w-1-site'), 'spec.md'), {
      recursive: true,
    })
    expect(messageOf(openWorkFromSpec, context(), path.join(repo.path, SPEC_FILE))).not.toBe('')
    expect(readEvents(repo.path)).toEqual([])
    expect(fs.existsSync(path.join(repo.path, SPEC_FILE))).toBe(true)
  })
})

describe(closeWorkOrTask.name, () => {
  it('closes the one open work, moves its folder and gives it where it is now, and throws AlreadySettledError for a work closed before', () => {
    const { folder } = openSite()
    writeFileIn(repo.path, `${folder}/5-my-notes.md`, 'n')
    const done = `.work/.done/${path.basename(folder)}`
    expect(closeWorkOrTask(context(), { name: undefined, outcome: 'done' })).toMatchObject({
      handle: 'w-1-site',
      folder: done,
      closed: { outcome: 'done' },
    })
    expect(fs.existsSync(path.join(repo.path, done, '5-my-notes.md'))).toBe(true)
    expect(() => {
      return closeWorkOrTask(context(), { name: 'w-1', outcome: 'done' })
    }).toThrow(AlreadySettledError)
    expect(shownNamedBy(context(), undefined)).toEqual([])
  })
})

/** A git whose checkout's top is `top`, and whose common .git is the temp repo's. */
const gitWithTop = (top: string): RunGit => {
  return (args) => {
    return args.includes('--git-common-dir') ? `${repo.path}/.git\n` : `${top}\n`
  }
}

describe(findMainCheckout.name, () => {
  it('is the checkout that holds the .git all worktrees share', () => {
    expect(findMainCheckout('/any', gitWithTop(repo.path))).toBe(repo.path)
  })
})

describe(recordingContextIn.name, () => {
  it('records as the lead from the main checkout, and as an agent from a worktree', () => {
    expect(recordingContextIn('/any', gitWithTop(repo.path))).toMatchObject({
      mainCheckout: repo.path,
      by: 'lead',
    })
    expect(recordingContextIn('/any', gitWithTop(`${repo.path}-wt`)).by).toBe('agent')
  })
})

describe(requireMayClose.name, () => {
  it('should let a work that is ready to close through, and refuse any other, one with no definition too, saying what it owes and that --given-up closes it', () => {
    const work = openSite()
    const noSpec = messageOf(requireMayClose, context(), 'w-1', gitSaying())
    expect(noSpec).toContain('w-1-site is not done: it owes a definition')
    expect(noSpec).toContain('yarn work close --given-up closes it all the same')
    writeFileIn(repo.path, `${work.folder}/spec.md`, SPEC)
    expect(messageOf(requireMayClose, context(), 'w-1', gitSaying())).toContain('it owes subtask 1 (build), A')
    const allDone = gitSaying([
      { subject: 'c', body: 'Work: w-1-site\nSubtask: 3' },
      { subject: 'b', body: 'Work: w-1-site\nSubtask: 2' },
      { subject: 'a', body: 'Work: w-1-site\nSubtask: 1' },
    ])
    expect(messageOf(requireMayClose, context(), 'w-1', allDone)).toContain('it owes subtask 4 (gate)')
    const onNewest = newEvent('gate-passed', { gate: 'prepush', head: '01'.repeat(20) })
    writeEvents(repo.path, '2026-12-13T10:00:00Z', onNewest)
    expect(messageOf(requireMayClose, context(), 'w-1', allDone)).toBe('')
  })

  describe('of a task', () => {
    const openTask = (...events: NewEvent[]) => {
      const now = new Date().toISOString()
      writeEvents(repo.path, now, newEvent('task-opened', { task: 't-1-fix', title: 'fix' }), ...events)
    }

    it('should refuse to close a task while an agent of it runs', () => {
      openTask(newEvent('agent-joined', { task: 't-1-fix', agent: 'a1', role: 'build' }))
      expect(messageOf(requireMayClose, context(), 't-1', gitSaying())).toContain('its agent build a1 is running')
    })

    it('should refuse to close a task whose newest commit no gate pass covers', () => {
      openTask()
      const committed = gitSaying([{ subject: 'fix', body: 'Task: t-1-fix' }])
      expect(messageOf(requireMayClose, context(), 't-1', committed)).toContain(
        'has no yarn precommit or yarn prepush'
      )
      writeEvents(
        repo.path,
        new Date().toISOString(),
        newEvent('gate-passed', { gate: 'precommit', head: '01'.repeat(20) })
      )
      expect(messageOf(requireMayClose, context(), 't-1', committed)).toBe('')
    })

    it('should close a task on a gate pass on a later commit that holds its newest one, and on no other commit', () => {
      const [NEWEST, LATER, ELSEWHERE] = ['01'.repeat(20), 'a'.repeat(40), 'b'.repeat(40)] as const
      const log = gitSaying([{ subject: 'fix', body: 'Task: t-1-fix' }])
      /** Git of a repo where only LATER has NEWEST as an ancestor. */
      const run: RunGit = (args, cwd) => {
        if (args[0] !== 'rev-list') {
          return log(args, cwd)
        }
        return args.includes(LATER) && args.includes(`^${NEWEST}`) ? `${LATER}\n` : ''
      }
      const passOn = (head: string) => {
        writeEvents(repo.path, new Date().toISOString(), newEvent('gate-passed', { gate: 'prepush', head }))
      }
      openTask()
      passOn(ELSEWHERE)
      expect(messageOf(requireMayClose, context(), 't-1', run)).toContain('on a later commit that holds it')
      passOn(LATER)
      expect(messageOf(requireMayClose, context(), 't-1', run)).toBe('')
    })
  })
})
