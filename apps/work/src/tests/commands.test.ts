import { Command } from '@bemoje/cli/Command'
import { LAW_BOOK } from './helpers/fixtures'
import type { RunGit } from '../git/runGit'
import { AlreadySettledError } from '../events/settlement'
import { addEventCommands } from '../commands/eventCommands'
import type { RecordingContext } from '../commands/recordingContext'
import type { EventType } from '../events/writtenEvent'
import type { Work } from '../works/works'
import { closeWorkOrTask } from '../commands/closeCommands'
import { describe } from 'vitest'
import { eventOfOptions } from '../commands/eventCommands'
import { expect } from 'vitest'
import { shownNamedBy } from '../commands/closeCommands'
import fs from 'node:fs'
import { gitSaying } from './helpers/fixtures'
import { it } from 'vitest'
import { newEvent } from './helpers/fixtures'
import { findCommand } from '@bemoje/cli/findCommand'
import { findMainCheckout } from '../git/mainCheckout'
import { messageOf } from './helpers/assertions'
import { makePaperFolderAndPath } from '../commands/workCommands'
import { openTask } from '../commands/taskCommands'
import { openWorkFromSpec } from '../commands/workCommands'
import path from 'node:path'
import { readEvents } from '../database/eventsTable'
import { recordEvent } from '../commands/eventCommands'
import { requireMayClose } from '../commands/closeCommands'
import { saveLawBook } from '../laws/saveLawBook'
import { useTempRepo } from './helpers/tempRepo'
import { recordingContextIn } from '../commands/recordingContext'
import { wholeNumberOfOption } from '../commands/wholeNumberOption'
import { worksOf } from '../works/works'
import { writeEvents } from './helpers/tempRepo'
import { writeFileIn } from './helpers/tempRepo'
import { writeNewSpec } from '../commands/workCommands'

const repo = useTempRepo()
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
  it('makes the event of the options: a number and a list from text, one text a list of one', () => {
    expect(eventFromOptions('note', { text: 'hi' })).toEqual({ type: 'note', by: 'lead', text: 'hi' })
    const asked = { question: 'Q?', options: 'only', says: ['a'], q: 5 }
    const event = eventOfOptions({ type: 'awaiting-owner', options: asked }, context('agent'), gitSaying())
    expect(event).toEqual({ type: 'awaiting-owner', by: 'agent', question: 'Q?', options: ['only'], says: ['a'] })
    expect(eventFromOptions('law-doubted', { law: '4', missing: 'm' })).toMatchObject({ law: 4 })
  })

  it('refuses a number option that is not digits: empty, true, an exponent, a port of letters', () => {
    for (const law of ['', true, '1e1', ' 4']) {
      expect(messageOf(eventFromOptions, 'law-doubted', { law, missing: 'm' })).toContain(
        '--law is a whole number'
      )
    }
    expect(messageOf(wholeNumberOfOption, 'port', 'abc')).toBe('--port is a whole number, not abc')
    expect(wholeNumberOfOption('port', '5941')).toBe(5941)
  })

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
    ])
    const cases: [EventType, Record<string, unknown>, string][] = [
      ['subtask-done', { subtask: 9, why: 'y' }, 'subtask 9 is no subtask of w-1-site (1, 2, 3, 4)'],
      ['subtask-done', { subtask: 1, why: 'y' }, 'done already'],
      ['subtask-done', { why: 'y' }, 'it names its subtask: --subtask N'],
      ['subtask-done', { subtask: 4, why: 'y' }, 'subtask 4 is a gate: it is done by a pass of the gate'],
      ['commit-placed', { commit: '0202020' }, 'has a Subtask: line of its own'],
      ['commit-placed', { commit: '9999999' }, 'is no commit of w-1-site'],
      ['commit-placed', { commit: 'xyz' }, 'not a sha'],
    ]
    for (const [type, opts, message] of cases) {
      expect(messageOf(eventFromOptions, type, { work: 'w-1-site', ...opts }, run)).toContain(message)
    }
    const placed = { work: 'w-1-site', commit: '0101010', subtask: 2 }
    expect(eventFromOptions('commit-placed', placed, run)).toMatchObject({ commit: '01'.repeat(20) })
  })

  it.skip('should take --task of an open task, and refuse --work and --task together')
})

describe(addEventCommands.name, () => {
  it('should give awaiting-owner, and question-reworded after --of, the options --question, --options, --says, --pick, --kind, --why, --how, --holds-up in that order, with --question and --options required of awaiting-owner only', () => {
    const event = addEventCommands(new Command('event'))
    const optionsOf = (type: string) => {
      // There is one: every type of event has a command
      return findCommand(event, type)!.options.filter((option) => {
        return option.long !== 'work' && option.long !== 'task' && option.long !== 'agent'
      })
    }
    const parts = ['question', 'options', 'says', 'pick', 'kind', 'why', 'how', 'holds-up']
    const asked = optionsOf('awaiting-owner')
    const reworded = optionsOf('question-reworded')
    expect(
      asked.map((option) => {
        return option.long
      })
    ).toEqual(parts)
    expect(
      reworded.map((option) => {
        return option.long
      })
    ).toEqual(['of', ...parts])
    expect(
      asked
        .filter((option) => {
          return option.required
        })
        .map((option) => {
          return option.long
        })
    ).toEqual(['question', 'options'])
    expect(
      reworded
        .filter((option) => {
          return option.required
        })
        .map((option) => {
          return option.long
        })
    ).toEqual(['of'])
  })
})

describe(recordEvent.name, () => {
  it('writes the event and gives its id with the number of a question, and the laws of the situation a doubt is', async () => {
    const options = ['a']
    expect(recordEvent(context(), newEvent('awaiting-owner', { question: 'Q?', options }))[0]).toMatch(/ Q1$/)
    await saveLawBook(repo.path, LAW_BOOK)
    const lines = recordEvent(context(), newEvent('law-doubted', { law: 1, missing: 'm' }))
    expect(lines[1]).toContain('The laws that hold now (`USING_A_LAW`)')
    expect(recordEvent(context(), newEvent('note', { text: 'n' }))).toHaveLength(1)
  })
})

describe(writeNewSpec.name, () => {
  it.skip("should print a new spec's path and refuse one that exists")
})

describe(openWorkFromSpec.name, () => {
  it.skip('should open a work from a valid spec and move it to spec.md')
  it.skip('should refuse a spec whose definition has problems, saying each, and take no number')
  it.skip('should take the open back when the spec cannot be moved')
  it.skip('should leave no folder of its own when the spec cannot be moved')
})

describe(openTask.name, () => {
  it.skip('should open a task with its own counter and folder')
})

describe(makePaperFolderAndPath.name, () => {
  it('puts a paper in the folder of the open work, named by the time and its name made into words', () => {
    openSite()
    const paper = makePaperFolderAndPath(context(), { name: 'my notes.md', now: 5 })
    expect(paper).toMatch(/^\.work\/\d{4}-\d\d-\d\d-w-1-site\/5-my-notes\.md$/)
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

  it.skip('should close a task given up and move its folder')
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

  it.skip('should refuse to close a task while an agent of it runs')
  it.skip('should refuse to close a task whose newest commit no gate pass covers')
})
