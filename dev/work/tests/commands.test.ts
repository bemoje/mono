import type { RunGit } from '../src/git/runGit'
import { AlreadySettledError } from '../src/events/settlement'
import type { RecordingContext } from '../src/commands/recordingContext'
import type { EventType } from '../src/events/writtenEvent'
import type { NewEvent } from '../src/events/writtenEvent'
import type { Work } from '../src/works/works'
import { closeWorkOrTask } from '../src/commands/closeCommands'
import { afterEach } from 'vitest'
import { approvalPromptLines } from '../src/commands/approvalPromptLines'
import { cli } from '../src/commands/cli'
import { describe } from 'vitest'
import { eventOfOptions } from '../src/commands/eventCommands'
import { expect } from 'vitest'
import { shownNamedBy } from '../src/commands/closeCommands'
import fs from 'node:fs'
import { directoryOfHandle } from '../src/works/workNames'
import { gitSaying } from './helpers/fixtures'
import { it } from 'vitest'
import { newEvent } from './helpers/fixtures'
import { findMainCheckout } from '../src/git/mainCheckout'
import { ownerPromptText } from '../src/commands/ownerPromptText'
import type { Question } from '../src/events/questions'
import { storedEvent } from './helpers/fixtures'
import { messageOf } from './helpers/assertions'
import { OPEN_HOW } from './helpers/fixtures'
import { openWork } from '../src/commands/openCommand'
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
/** Opens the work w-1-site as its opening records it, with `spec` in its directory when one is given. */
const openSite = (spec?: string): Work => {
  // there is one: the event opens it
  const work = worksOf(
    writeEvents(repo.path, '2026-12-12T10:00:00Z', newEvent('work-opened', { work: 'w-1-site', title: 'site' }))
  )[0]!
  if (spec !== undefined) {
    writeFileIn(repo.path, `${work.directory}/spec.md`, spec)
  }
  return work
}

describe(eventOfOptions.name, () => {
  it('takes the question a settled event names by its number, and a reworded one only for a question there is', () => {
    const options = ['a']
    const [asked] = writeEvents(
      repo.path,
      '2026-12-12T10:00:00Z',
      newEvent('awaiting-owner', { question: 'Q?', options, pick: 'a' }),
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

// parsed only: nothing is run, so no event is written and no site is started
describe('the number options of the command line of work', () => {
  it('should read a field of an event that is a number, and the port of the site, as numbers', () => {
    const optsOf = (line: string) => {
      return cli.parseArgv(line.split(' ')).opts
    }
    expect(optsOf('event commit-placed --work w-1 --commit abc --subtask 2')).toMatchObject({ subtask: 2 })
    expect(optsOf('serve --port 6000')).toMatchObject({ port: 6000 })
  })
})

describe(ownerPromptText.name, () => {
  const textOf = (body: object) => {
    // The cast holds because the body of each test is a question of its type
    return ownerPromptText(storedEvent('1', '2026-12-12T10:00:00Z', { q: 7, ...body }) as Question)
  }
  const asked = (options: string[], rest: object = {}) => {
    return textOf({ type: 'awaiting-owner', question: 'Which colour?', options, ...rest })
  }
  const record = 'yarn work event settled --event Q7 --how answered --answer'

  it('should hold the question and its own options only, the recommended first and marked, and record each', () => {
    const text = asked(['Amber: it warns', "Red: it's a stop"], { says: ['amber', 'red'], pick: 'amber' })
    expect(text).toContain('    Which colour?\n    Recommended: amber\n')
    expect(text).toContain(
      "label | description:\n    amber (Recommended) | Amber: it warns\n    red | Red: it's a stop\n  Record"
    )
    expect(text).toContain(`${record} 'amber'`)
    expect(text).toContain(`${record} 'red'`)
    expect(text).toContain(`${record} '<their words>'`)
    expect(text).toContain('Closed with no pick')
  })

  it('should show all of four options, the text as the word of one with none, the first recommended with no pick', () => {
    const options = ["it's `a`", 'b', 'c', 'd']
    const text = asked(options)
    expect(text).toContain("    Recommended: it's `a`\n")
    expect(text).toContain("    it's `a` (Recommended) | it's `a`\n    b | b\n    c | c\n    d | d\n  Record")
    expect(text).toContain(`${record} 'it'\\''s \`a\`'`)
  })

  it('should ask for a second option where a question has one, as a prompt takes no fewer', () => {
    expect(asked(['Merged it'], { kind: 'action', how: 'gh pr merge 1' })).toContain('takes two at least')
    expect(asked(['Merged it'], { kind: 'action', how: 'gh pr merge 1' })).toContain('Steps: gh pr merge 1')
    expect(asked(['a', 'b'])).not.toContain('takes two at least')
  })

  it('should ask a law proposal as yes or no, leaving the law to the owner', () => {
    const text = textOf({ type: 'law-proposal', change: 'repeal', law: 2, text: 'Never.', reason: 'Old.' })
    expect(text).toContain('Law proposal, repeal of LAW-2: Never.\n    Reason: Old.\n    Recommended: yes\n')
    expect(text).toContain('yes (Recommended) |')
    expect(text).toContain('the law is yours to make')
    expect(text).toContain(`${record} 'no'`)
  })
})

describe(approvalPromptLines.name, () => {
  it('should ask an owner review of an open work until it is answered or its work closed', () => {
    openSite()
    const review = { question: 'Approved?', options: ['Yes'], pick: 'Yes', work: 'w-1-site', approval: 'review' }
    const [asked] = writeEvents(repo.path, '2026-12-12T11:00:00Z', newEvent('awaiting-owner', review))
    expect(approvalPromptLines(repo.path)).toEqual([expect.stringContaining('--event Q1')])
    const answer = { event: asked?.id, how: 'answered', answer: 'changes' }
    writeEvents(repo.path, '2026-12-12T12:00:00Z', newEvent('settled', answer))
    expect(approvalPromptLines(repo.path)).toEqual([])
    writeEvents(repo.path, '2026-12-12T13:00:00Z', newEvent('awaiting-owner', review))
    closeWorkOrTask(context(), { name: 'w-1-site', outcome: 'given-up' })
    expect(approvalPromptLines(repo.path)).toEqual([])
  })
})

describe(openWork.name, () => {
  const SPEC_FILE = '.work/specs/site.md'
  const openFromSpec = () => {
    return openWork(context(), { spec: path.join(repo.path, SPEC_FILE) }, OPEN_HOW)
  }

  it('should open a work from a valid spec and move it to spec.md', async () => {
    writeFileIn(repo.path, SPEC_FILE, SPEC)
    const work = await openFromSpec()
    expect(work).toMatchObject({ handle: 'w-1-site', title: 'site' })
    expect(fs.readFileSync(path.join(repo.path, work.directory, 'spec.md'), 'utf8')).toBe(SPEC)
    expect(fs.existsSync(path.join(repo.path, SPEC_FILE))).toBe(false)
  })

  it('should read a spec that opens with a table of contents above its title', async () => {
    const contents = ['- [site](#site)', '  - [Subtask 1: A (build, opus)](#subtask-1-a-build-opus)', '']
    writeFileIn(repo.path, SPEC_FILE, [...contents, SPEC].join('\n'))
    const work = await openFromSpec()
    expect(work).toMatchObject({ handle: 'w-1-site', title: 'site' })
  })

  it('should refuse a spec whose definition has problems, saying each, and take no number', async () => {
    writeFileIn(
      repo.path,
      SPEC_FILE,
      ['# site', '### Subtask 1: A (build, opus)', '### Subtask 3: B (tests)'].join('\n')
    )
    await expect(openFromSpec()).rejects.toThrow(/defines no work:\n- .+\n- /)
    writeFileIn(repo.path, SPEC_FILE, SPEC)
    expect((await openFromSpec()).handle).toBe('w-1-site')
  })

  it('should take the open back when the spec cannot be moved', async () => {
    writeFileIn(repo.path, SPEC_FILE, SPEC)
    vi.spyOn(Date, 'now').mockReturnValue(Date.parse('2026-12-12T10:00:00Z'))
    // A directory where the spec is to go makes the move fail
    fs.mkdirSync(path.join(repo.path, directoryOfHandle('2026-12-12T10:00:00.000Z', 'w-1-site'), 'spec.md'), {
      recursive: true,
    })
    await expect(openFromSpec()).rejects.toThrow()
    expect(readEvents(repo.path)).toEqual([])
    expect(fs.existsSync(path.join(repo.path, SPEC_FILE))).toBe(true)
  })
})

describe(closeWorkOrTask.name, () => {
  it('closes the one open work, moves its directory and gives it where it is now, and throws AlreadySettledError for a work closed before', () => {
    const { directory } = openSite()
    writeFileIn(repo.path, `${directory}/5-my-notes.md`, 'n')
    const done = `.work/.done/${path.basename(directory)}`
    expect(closeWorkOrTask(context(), { name: undefined, outcome: 'done' })).toMatchObject({
      handle: 'w-1-site',
      directory: done,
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
    writeFileIn(repo.path, `${work.directory}/spec.md`, SPEC)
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
      const [ELSEWHERE, LATER] = ['01'.repeat(20), '02'.repeat(20)] as const
      // the commits of `gitSaying` have the same parent, but for the one that is given another
      const run = gitSaying([
        { subject: 'elsewhere' },
        { subject: 'later', parent: '03'.repeat(20) },
        { subject: 'fix', body: 'Task: t-1-fix' },
      ])
      const passOn = (sha: string) => {
        const pass = { gate: 'prepush', head: 'x', tree: sha.replaceAll('0', 'e') }
        writeEvents(repo.path, new Date().toISOString(), newEvent('gate-passed', pass))
      }
      openTask()
      passOn(ELSEWHERE)
      expect(messageOf(requireMayClose, context(), 't-1', run)).toContain('on a later commit that holds it')
      passOn(LATER)
      expect(messageOf(requireMayClose, context(), 't-1', run)).toBe('')
    })
  })
})
