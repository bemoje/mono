import { LAW_BOOK } from './helpers/workRepo'
import type { RunGit } from '../git/runGit'
import { SettledAlready } from '../events/settledAlready'
import type { WorkContext } from '../commands/workContext'
import { closeWork } from '../commands/pieceCommands'
import { describe } from 'vitest'
import { eventOfOptions } from '../commands/eventCommand'
import { expect } from 'vitest'
import { foundPieces } from '../commands/pieceCommands'
import fs from 'node:fs'
import { gitSaying } from './helpers/workRepo'
import { it } from 'vitest'
import { lead } from './helpers/workRepo'
import { mainCheckout } from '../git/runGit'
import { messageOf } from './helpers/workRepo'
import { newPaperPath } from '../commands/pieceCommands'
import { openWork } from '../commands/pieceCommands'
import path from 'node:path'
import { readEvents } from '../events/eventStore'
import { recordEvent } from '../commands/eventCommand'
import { saveLawBook } from '../laws/saveLawBook'
import { useTempRepo } from './helpers/workRepo'
import { workContext } from '../commands/workContext'
import { writeEvents } from './helpers/workRepo'
import { writeFile } from './helpers/workRepo'

const repo = useTempRepo()
const context = (by: WorkContext['by'] = 'lead'): WorkContext => {
  return { main: repo.path, events: readEvents(repo.path), by }
}
type Type = Parameters<typeof eventOfOptions>[0]
const optionsOf = (type: Type, opts: Record<string, unknown>, run: RunGit = gitSaying()) => {
  return eventOfOptions(type, opts, context(), run)
}

describe(eventOfOptions.name, () => {
  it('makes the event of the options: a number and a list from text, one text a list of one', () => {
    expect(optionsOf('note', { text: 'hi' })).toEqual({ type: 'note', by: 'lead', text: 'hi' })
    const asked = { question: 'Q?', options: 'only', says: ['a'], q: 5 }
    const event = eventOfOptions('awaiting-owner', asked, context('agent'), gitSaying())
    expect(event).toEqual({ type: 'awaiting-owner', by: 'agent', question: 'Q?', options: ['only'], says: ['a'] })
    expect(optionsOf('law-doubted', { law: '4', missing: 'm' })).toMatchObject({ law: 4 })
  })

  it('takes the question a settled event names by its number, and a reworded one only for a question there is', () => {
    const options = ['a']
    const [asked] = writeEvents(
      repo.path,
      '2026-12-12T10:00:00Z',
      lead('awaiting-owner', { question: 'Q?', options }),
      lead('law-proposal', { change: 'new', text: 't', reason: 'r' })
    )
    expect(optionsOf('settled', { event: 'Q1', how: 'done' })).toMatchObject({ event: asked!.id })
    expect(messageOf(optionsOf, 'settled', { event: 'Q7', how: 'done' })).toContain('no question has that number')
    expect(optionsOf('question-reworded', { of: 'q1', question: 'New?' })).toMatchObject({ of: 'Q1' })
    expect(messageOf(optionsOf, 'question-reworded', { of: 'Q2', question: 'x' })).toContain('no question')
  })

  it('refuses a task-done or commit-placed of a task or a commit its piece has not, and gives a commit by its whole sha', () => {
    openWork(context(), { title: 'site' })
    writeFile(
      repo.path,
      `${foundPieces(context(), 'site')[0]!.folder}/1-plan.md`,
      '### Task 1: A\n### Task 2: B\n'
    )
    const run = gitSaying([
      { subject: 'a', body: 'Work: w-1-site' },
      { subject: 'b', body: 'Work: w-1-site\nTask: 1' },
    ])
    const cases: [Type, Record<string, unknown>, string][] = [
      ['task-done', { task: 3, why: 'y' }, 'task 3 is no task of w-1-site (1, 2)'],
      ['task-done', { task: 1, why: 'y' }, 'done already'],
      ['commit-placed', { commit: '2222222' }, 'has a Task: line of its own'],
      ['commit-placed', { commit: '9999999' }, 'is no commit of w-1-site'],
      ['commit-placed', { commit: 'xyz' }, 'not a sha'],
    ]
    for (const [type, opts, message] of cases) {
      expect(messageOf(optionsOf, type, { work: 'w-1-site', ...opts }, run)).toContain(message)
    }
    const placed = { work: 'w-1-site', commit: '1111111', task: 2 }
    expect(optionsOf('commit-placed', placed, run)).toMatchObject({ commit: '1'.repeat(40) })
  })
})

describe(recordEvent.name, () => {
  it('writes the event and gives its id with the number of a question, and the laws of the situation a doubt is', async () => {
    const options = ['a']
    expect(recordEvent(context(), lead('awaiting-owner', { question: 'Q?', options }))[0]).toMatch(/ Q1$/)
    await saveLawBook(repo.path, LAW_BOOK)
    const lines = recordEvent(context(), lead('law-doubted', { law: 1, missing: 'm' }))
    expect(lines[1]).toContain('The laws that hold now (`USING_A_LAW`)')
    expect(recordEvent(context(), lead('note', { text: 'n' }))).toHaveLength(1)
  })
})

describe('the commands of a piece of work', () => {
  it('openWork gives each piece the next number, and takes no number for a title that names nothing', () => {
    const opened = openWork(context(), { title: 'Laws page', tasks: ['1,2', '4'] })
    expect(opened).toMatchObject({ handle: 'w-1-laws-page', tasks: [1, 2, 4] })
    expect(messageOf(openWork, context(), { title: '!!!' })).toContain('no letter or digit')
    expect(messageOf(openWork, context(), { title: 'x', tasks: ['a'] })).toContain('not "a"')
    expect(openWork(context(), { title: 'Next' }).number).toBe(2)
  })

  it('closeWork closes the one open piece, moves its folder and gives it where it is now, and throws SettledAlready for a piece closed before', () => {
    openWork(context(), { title: 'site' })
    const paper = newPaperPath(context(), { name: 'my notes.md', now: 5 })
    expect(paper).toMatch(/^\.work\/\d{4}-\d\d-\d\d-w-1-site\/5-my-notes\.md$/)
    writeFile(repo.path, paper, 'n')
    const done = `.work/.done/${path.basename(path.dirname(paper))}`
    expect(closeWork(context(), undefined, 'done')).toMatchObject({
      handle: 'w-1-site',
      folder: done,
      closed: { outcome: 'done' },
    })
    expect(fs.existsSync(path.join(repo.path, done, '5-my-notes.md'))).toBe(true)
    expect(() => {
      return closeWork(context(), 'w-1', 'done')
    }).toThrow(SettledAlready)
    expect(foundPieces(context(), undefined)).toEqual([])
  })
})

describe('where a command runs', () => {
  const saying = (top: string): RunGit => {
    return (args) => {
      return args.includes('--git-common-dir') ? `${repo.path}/.git\n` : `${top}\n`
    }
  }

  it('the main checkout holds the .git all worktrees share; the lead records from it, an agent from a worktree', () => {
    expect(mainCheckout('/any', saying(repo.path))).toBe(repo.path)
    expect(workContext('/any', saying(repo.path))).toMatchObject({ main: repo.path, by: 'lead' })
    expect(workContext('/any', saying(`${repo.path}-wt`)).by).toBe('agent')
  })
})
