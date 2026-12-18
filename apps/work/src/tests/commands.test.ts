import { openWorkWithPlan } from '../commands/workCommands'
import { requireReadyToClose } from '../commands/workCommands'
import { Command } from '@bemoje/cli/Command'
import { LAW_BOOK } from './helpers/fixtures'
import type { RunGit } from '../git/runGit'
import { AlreadySettledError } from '../events/settlement'
import { addEventCommands } from '../commands/eventCommands'
import type { RecordingContext } from '../commands/recordingContext'
import type { EventType } from '../events/writtenEvent'
import { closeWork } from '../commands/workCommands'
import { describe } from 'vitest'
import { eventOfOptions } from '../commands/eventCommands'
import { expect } from 'vitest'
import { shownWorksNamedBy } from '../commands/workCommands'
import fs from 'node:fs'
import { gitSaying } from './helpers/fixtures'
import { it } from 'vitest'
import { newEvent } from './helpers/fixtures'
import { findCommand } from '@bemoje/cli/findCommand'
import { findMainCheckout } from '../git/mainCheckout'
import { messageOf } from './helpers/assertions'
import { makePaperFolderAndPath } from '../commands/workCommands'
import { openWork } from '../commands/workCommands'
import { planSubtasks } from '../works/planSubtasks'
import path from 'node:path'
import { readEvents } from '../database/eventsTable'
import { recordEvent } from '../commands/eventCommands'
import { saveLawBook } from '../laws/saveLawBook'
import { useTempRepo } from './helpers/tempRepo'
import { recordingContextIn } from '../commands/recordingContext'
import { wholeNumberOfOption } from '../commands/wholeNumberOption'
import { writeEvents } from './helpers/tempRepo'
import { writeFileIn } from './helpers/tempRepo'

const repo = useTempRepo()
const context = (by: RecordingContext['by'] = 'lead'): RecordingContext => {
  return { mainCheckout: repo.path, events: readEvents(repo.path), by }
}
const eventFromOptions = (type: EventType, opts: Record<string, unknown>, run: RunGit = gitSaying()) => {
  return eventOfOptions({ type, options: opts }, context(), run)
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

  it('refuses a task-done or commit-placed of a subtask or a commit its work has not, and gives a commit by its whole sha', () => {
    const { folder } = openWork(context(), { title: 'site' })
    writeFileIn(repo.path, `${folder}/1-plan.md`, '### Task 1: A\n### Task 2: B\n')
    const run = gitSaying([
      { subject: 'a', body: 'Work: w-1-site' },
      { subject: 'b', body: 'Work: w-1-site\nTask: 1' },
    ])
    const cases: [EventType, Record<string, unknown>, string][] = [
      ['task-done', { task: 3, why: 'y' }, 'subtask 3 is no subtask of w-1-site (1, 2)'],
      ['task-done', { task: 1, why: 'y' }, 'done already'],
      ['commit-placed', { commit: '0202020' }, 'has a Task: line of its own'],
      ['commit-placed', { commit: '9999999' }, 'is no commit of w-1-site'],
      ['commit-placed', { commit: 'xyz' }, 'not a sha'],
    ]
    for (const [type, opts, message] of cases) {
      expect(messageOf(eventFromOptions, type, { work: 'w-1-site', ...opts }, run)).toContain(message)
    }
    const placed = { work: 'w-1-site', commit: '0101010', task: 2 }
    expect(eventFromOptions('commit-placed', placed, run)).toMatchObject({ commit: '01'.repeat(20) })
  })
})

describe(addEventCommands.name, () => {
  it('should give awaiting-owner, and question-reworded after --of, the options --question, --options, --says, --pick, --kind, --why, --how, --holds-up in that order, with --question and --options required of awaiting-owner only', () => {
    const event = addEventCommands(new Command('event'))
    const optionsOf = (type: string) => {
      // There is one: every type of event has a command
      return findCommand(event, type)!.options.filter((option) => {
        return option.long !== 'work' && option.long !== 'agent'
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

describe(openWork.name, () => {
  it('gives each work the next number, and takes no number for a title that names nothing', () => {
    const opened = openWork(context(), { title: 'Laws page', tasks: ['1,2', '4'] })
    expect(opened).toMatchObject({ handle: 'w-1-laws-page', tasks: [1, 2, 4] })
    expect(messageOf(openWork, context(), { title: '!!!' })).toContain('no letter or digit')
    expect(messageOf(openWork, context(), { title: 'x', tasks: ['a'] })).toContain('not "a"')
    expect(openWork(context(), { title: 'Next' }).number).toBe(2)
  })
})

describe(makePaperFolderAndPath.name, () => {
  it('puts a paper in the folder of the open work, named by the time and its name made into words', () => {
    openWork(context(), { title: 'site' })
    const paper = makePaperFolderAndPath(context(), { name: 'my notes.md', now: 5 })
    expect(paper).toMatch(/^\.work\/\d{4}-\d\d-\d\d-w-1-site\/5-my-notes\.md$/)
  })
})

describe(closeWork.name, () => {
  it('closes the one open work, moves its folder and gives it where it is now, and throws AlreadySettledError for a work closed before', () => {
    const { folder } = openWork(context(), { title: 'site' })
    writeFileIn(repo.path, `${folder}/5-my-notes.md`, 'n')
    const done = `.work/.done/${path.basename(folder)}`
    expect(closeWork(context(), undefined, 'done')).toMatchObject({
      handle: 'w-1-site',
      folder: done,
      closed: { outcome: 'done' },
    })
    expect(fs.existsSync(path.join(repo.path, done, '5-my-notes.md'))).toBe(true)
    expect(() => {
      return closeWork(context(), 'w-1', 'done')
    }).toThrow(AlreadySettledError)
    expect(shownWorksNamedBy(context(), undefined)).toEqual([])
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

describe(openWorkWithPlan.name, () => {
  it('should open the work and write its plan with a subtask line to fill in and a review line only for each review given, and give the work with it', () => {
    const planOf = (work: { plan?: string }) => {
      // there is one: openWorkWithPlan gives the work its plan
      return fs.readFileSync(path.join(repo.path, work.plan!), 'utf8')
    }
    const none = openWorkWithPlan(context(), { title: 'Plain' })
    expect(none).toMatchObject({ handle: 'w-1-plain', plan: expect.stringContaining('.work/') })
    expect(planOf(none)).toBe('# Plain\n\n### Task 1: <title> (<model>)\n')
    expect(planSubtasks(planOf(none))).toEqual([])
    const claude = planOf(openWorkWithPlan(context(), { title: 'Claude', claudeReview: true }))
    expect(claude).toContain('- Claude review: yes\n')
    expect(claude).not.toContain('Owner')
    const owner = planOf(openWorkWithPlan(context(), { title: 'Owner', ownerReview: true }))
    expect(owner).toContain('- Owner review: yes\n')
    expect(owner).not.toContain('Claude')
    const both = planOf(openWorkWithPlan(context(), { title: 'Both', claudeReview: true, ownerReview: true }))
    expect(both).toContain('- Claude review: yes\n- Owner review: yes\n\n### Task 1')
  })

  it('should write no plan when the title names nothing, as no work is opened', () => {
    expect(messageOf(openWorkWithPlan, context(), { title: '!!!' })).toContain('no letter or digit')
    expect(readEvents(repo.path)).toEqual([])
    expect(fs.existsSync(path.join(repo.path, '.work'))).toBe(false)
  })
})

describe(requireReadyToClose.name, () => {
  const subtasksPlan = '### Task 1: A (opus)\n'

  it('should let a work that is ready to close through, and refuse any other, one with no definition too, saying what it owes and that --given-up closes it', () => {
    const work = openWork(context(), { title: 'site' })
    const noPlan = messageOf(requireReadyToClose, context(), 'w-1', gitSaying())
    expect(noPlan).toContain('w-1-site is not done; it owes a definition')
    expect(noPlan).toContain('yarn work close --given-up closes it all the same')
    writeFileIn(repo.path, `${work.folder}/1-plan.md`, subtasksPlan)
    expect(messageOf(requireReadyToClose, context(), 'w-1', gitSaying())).toContain('it owes subtask 1, A')
    const subtasksDone = gitSaying([{ subject: 'a', body: 'Work: w-1-site\nTask: 1' }])
    expect(messageOf(requireReadyToClose, context(), 'w-1', subtasksDone)).toContain('it owes the tests')
    const passed = newEvent('gate-passed', { gate: 'prepush', head: 'abc' })
    const testsDone = gitSaying([
      { subject: 'a', body: 'Work: w-1-site\nTask: 1' },
      { subject: 'b', body: 'Work: w-1-site\nTask: tests' },
    ])
    writeEvents(repo.path, '2026-12-13T10:00:00Z', passed)
    expect(messageOf(requireReadyToClose, context(), 'w-1', testsDone)).toBe('')
  })
})

describe('task-done of a later subtask', () => {
  it('should take a task-done with --step review or --step tests, and refuse one with both --task and --step or neither', () => {
    const { folder } = openWork(context(), { title: 'site' })
    writeFileIn(repo.path, `${folder}/1-plan.md`, '### Task 1: A (opus)\n')
    const done = (opts: Record<string, unknown>) => {
      return eventFromOptions('task-done', { work: 'w-1-site', why: 'nothing to change', ...opts })
    }
    expect(done({ step: 'review' })).toMatchObject({ type: 'task-done', step: 'review' })
    expect(done({ step: 'tests' })).toMatchObject({ step: 'tests' })
    expect(done({ task: 1 })).toMatchObject({ task: 1 })
    expect(messageOf(done, { step: 'review', task: 1 })).toContain(
      'it names a subtask (--task) or a later subtask (--step), one of them'
    )
    expect(messageOf(done, {})).toContain('it names a subtask (--task) or a later subtask (--step), one of them')
    expect(messageOf(done, { step: 'closing' })).toContain('step')
  })
})
