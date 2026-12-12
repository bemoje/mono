import { LAW_BOOK } from './helpers/lawBook'
import type { Law } from '../laws/Law'
import { WHEN_OF_EVENT } from '../laws/lawReminders'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { lawsAt } from '../laws/lawReminders'

const cite = (n: number) => {
  return ['LAW', n].join('-')
}

describe(lawsAt.name, () => {
  it('should print the laws that hold in a situation, and nothing when none does', () => {
    const using = lawsAt('USING_A_LAW', LAW_BOOK.laws)
    expect(using).toContain('The laws that hold now (`USING_A_LAW`):')
    expect(using).toContain(`**${cite(1)}.`)
    expect(using).not.toContain(cite(3))
    expect(lawsAt('NO_SUCH_SITUATION', LAW_BOOK.laws)).toBe('')
    expect(lawsAt('USING_A_LAW', [])).toBe('')
  })

  it('should leave out a repealed law, and a law whose unless names the situation', () => {
    const base = LAW_BOOK.laws[0]!
    const laws: Law[] = [
      { ...base, number: 40, when: [{ when: 'FIRST', reason: 'r', check: 'c' }] },
      {
        ...base,
        number: 41,
        when: [{ when: 'FIRST', reason: 'r', check: 'c' }],
        repealed: { on: '2026-12-01', why: 'no longer' },
      },
      {
        ...base,
        number: 42,
        when: [
          { when: 'FIRST', reason: 'r', check: 'c' },
          { when: 'SECOND', reason: 'r', check: 'c' },
        ],
        unless: [{ when: 'FIRST' }],
      },
    ]
    const text = lawsAt('FIRST', laws)
    expect(text).toContain(`**${cite(40)}.`)
    expect(text).not.toContain(cite(41))
    expect(text).not.toContain(cite(42))
    expect(lawsAt('SECOND', laws)).toContain(`**${cite(42)}.`)
  })
})

describe('WHEN_OF_EVENT', () => {
  it('should name only situations of the law book', () => {
    for (const when of Object.values(WHEN_OF_EVENT)) {
      expect(LAW_BOOK.whens).toHaveProperty(when)
    }
  })
})
