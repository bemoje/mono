import type { NewWorkEvent } from '../events/workEvents'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { gatheredFacts } from './helpers/gatheredFacts'
import { it } from 'vitest'
import { statusText } from '../status/statusText'
import { useTempDir } from './helpers/useTempDir'
import { writeEvents } from './helpers/gatheredFacts'

const T0 = '2026-12-12T10:00:00.000Z'
const NOW = '2026-12-12T12:00:00.000Z'

const question = (
  text: string,
  over: Partial<Extract<NewWorkEvent, { type: 'awaiting-owner' }>> = {}
): NewWorkEvent => {
  return { type: 'awaiting-owner', by: 'lead', question: text, options: ['Yes, now', 'Later'], ...over }
}

describe(statusText.name, () => {
  const main = useTempDir()
  const textOf = (events: readonly NewWorkEvent[], commits: Parameters<typeof gatheredFacts>[2] = []) => {
    writeEvents(main.path, [{ at: T0, events }])
    return statusText(gatheredFacts(main.path, NOW, commits))
  }

  it('should say what is none in each section of a checkout with no events', () => {
    expect(textOf([])).toBe(
      [
        `# Work status (made ${NOW}; the site: yarn work serve)`,
        '',
        '## What comes next',
        '',
        '(no order set)',
        '',
        '## Laws proposed, doubted or broken',
        '',
        '(none)',
        '',
        '## Waiting on the owner',
        '',
        '(nothing)',
        '',
        '## Pieces of work',
        '',
        '(none open)',
        '',
        '## Blocked, and found',
        '',
        '(none)',
        '',
        '',
      ].join('\n')
    )
  })

  it('should give the latest order, numbered', () => {
    const text = textOf([
      { type: 'order-set', by: 'lead', list: ['the old order'] },
      { type: 'order-set', by: 'lead', list: ['w-1 first', 'then the rest'] },
    ])
    expect(text).toContain('## What comes next\n\n1. w-1 first\n2. then the rest\n')
    expect(text).not.toContain('the old order')
  })

  it('should put a question that holds something up first, with its options, and keep one with a pick short', () => {
    const text = textOf([
      question('Which name?', { pick: 'the first: it is shorter' }),
      question('Plain?'),
      question('May it be published?', { holdsUp: 'the release', says: ['yes', 'later'], pick: 'yes' }),
      question('Holds nothing?', { holdsUp: 'nothing, it can wait' }),
    ])
    const lines = text.split('\n')
    const at = lines.indexOf('## Waiting on the owner')
    expect(lines.slice(at + 2, at + 6)).toEqual([
      '- Q3: May it be published? (holds up: the release) (pick: yes) [yes / later]',
      '- Q1: Which name? (pick: the first: it is shorter)',
      '- Q2: Plain? [Yes, now / Later]',
      '- Q4: Holds nothing? [Yes, now / Later]',
    ])
  })

  it('should say a question as it reads after it was said anew, and leave out what is settled', () => {
    const written = writeEvents(main.path, [{ at: T0, events: [question('Old words?'), question('Answered?')] }])
    const text = textOf([
      { type: 'question-reworded', by: 'lead', of: 'Q1', question: 'New words?' },
      { type: 'settled', by: 'hook', event: written[1]!.id, how: 'answered', answer: 'yes' },
    ])
    expect(text).toContain('- Q1: New words? [Yes, now / Later]')
    expect(text).not.toContain('Old words?')
    expect(text).not.toContain('Answered?')
  })

  it('should list what is deferred, the nearest date first, then what waits on the owner, and count what is beyond six', () => {
    const deferred = (what: string, until: string): NewWorkEvent => {
      return { type: 'deferred', by: 'lead', what, until }
    }
    const text = textOf([
      deferred('rest', 'the next piece'),
      deferred('owner', 'the owner says so'),
      deferred('late', '2026-12-30, the release'),
      deferred('soon', '2026-12-19'),
      deferred('a', 'x'),
      deferred('b', 'x'),
      deferred('c', 'x'),
    ])
    const lines = text.split('\n')
    const at = lines.indexOf('Deferred:')
    expect(lines.slice(at + 1, at + 8)).toEqual([
      '- soon (until 2026-12-19)',
      '- late (until 2026-12-30, the release)',
      '- owner (until the owner says so)',
      '- rest (until the next piece)',
      '- a (until x)',
      '- b (until x)',
      '- and 1 more deferred, listed on the site: yarn work serve',
    ])
  })

  it('should give a line for each law proposed, doubted or broken', () => {
    const text = textOf([
      { type: 'law-proposal', by: 'lead', change: 'repeal', law: 4, text: 'No more.', reason: 'why' },
      { type: 'law-proposal', by: 'lead', change: 'new', text: 'A new one.', reason: 'why' },
      { type: 'law-doubted', by: 'lead', law: 2, missing: 'the check' },
      { type: 'law-broken', by: 'lead', law: 3, what: 'a token printed', done: 'told the owner' },
    ])
    expect(text).toContain(
      [
        '## Laws proposed, doubted or broken',
        '',
        '- Q1: repeal of LAW-4: No more.',
        '- Q2: new: A new one.',
        '- LAW-2 in doubt: the check',
        '- LAW-3 broken: a token printed; done: told the owner',
      ].join('\n')
    )
  })

  it('should give a line for each open piece with its agents, tasks and commits, and count the closed', () => {
    const text = textOf(
      [
        { type: 'work-opened', by: 'lead', work: 'w-1-laws', title: 'Laws' },
        { type: 'work-opened', by: 'lead', work: 'w-2-bare', title: 'Bare' },
        { type: 'work-opened', by: 'lead', work: 'w-3-over', title: 'Over' },
        { type: 'work-closed', by: 'lead', work: 'w-3-over', outcome: 'done' },
        { type: 'agent-joined', by: 'hook', work: 'w-1-laws', agent: 'a1', role: 'builder' },
        { type: 'agent-joined', by: 'hook', work: 'w-1-laws', agent: 'a2', role: 'reviewer' },
        { type: 'agent-reported', by: 'hook', work: 'w-1-laws', agent: 'a2', did: 'fine' },
        { type: 'agent-dispatched', by: 'hook', what: 'a search' },
      ],
      [{ subject: 'feat: laws', body: 'Work: w-1-laws', files: ['a.ts'] }]
    )
    expect(text).toContain(
      [
        '## Pieces of work',
        '',
        '- w-1-laws: Laws (agents: builder at work, reviewer reported; commits 1)',
        '- w-2-bare: Bare',
        '- 1 closed in the last week, listed on the site: yarn work serve',
        '- 1 agent(s) with no piece of work may still be at work',
      ].join('\n')
    )
  })

  it('should give what is blocked and what was found', () => {
    const text = textOf([
      { type: 'work-opened', by: 'lead', work: 'w-1-laws', title: 'Laws' },
      { type: 'blocked', by: 'lead', work: 'w-1-laws', on: 'the gate' },
      { type: 'blocked', by: 'lead', on: 'GitHub' },
      { type: 'found', by: 'lead', where: 'libs/x', what: 'a bug' },
    ])
    expect(text).toContain(
      [
        '## Blocked, and found',
        '',
        '- blocked (w-1-laws): on the gate',
        '- blocked: on GitHub',
        '- found: libs/x: a bug',
      ].join('\n')
    )
  })

  it('should stay under 7,500 characters, cut inside its sections, and say how many more the page has', () => {
    const many = Array.from({ length: 120 }, (_, i): NewWorkEvent => {
      return { type: 'found', by: 'lead', where: `file ${i}`, what: 'x'.repeat(300) }
    })
    const text = textOf([...many, { type: 'order-set', by: 'lead', list: ['one', 'two'] }])
    expect(text.length).toBeLessThanOrEqual(7500)
    expect(text).toContain('1. one\n2. two')
    expect(text).toMatch(/- and \d+ more on the site: yarn work serve/)
    // A long line is cut to 200 characters
    expect(text).toContain(`- found: file 0: ${'x'.repeat(180)}...`)
    expect(text).toContain('## Blocked, and found')
  })

  it('should take the laws whole before the other sections get their share', () => {
    const doubts = Array.from({ length: 5 }, (_, i): NewWorkEvent => {
      return { type: 'law-doubted', by: 'lead', law: 1, missing: `${i} ${'y'.repeat(300)}` }
    })
    const founds = Array.from({ length: 80 }, (_, i): NewWorkEvent => {
      return { type: 'found', by: 'lead', where: `file ${i}`, what: 'x'.repeat(300) }
    })
    const text = textOf([...founds, ...doubts])
    for (let i = 0; i < 5; i++) {
      expect(text).toContain(`- LAW-1 in doubt: ${i} ${'y'.repeat(300)}`)
    }
    expect(text.length).toBeLessThanOrEqual(7500)
  })
})
