import { LAW_BOOK } from './helpers/lawBook'
import type { LawDraft } from '../laws/lawEdits'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { withChangedLaw } from '../laws/lawEdits'
import { withNewLaw } from '../laws/lawEdits'
import { withRepealedLaw } from '../laws/lawEdits'
import { withSituation } from '../laws/lawEdits'

const DRAFT: LawDraft = {
  law: 'Never on a Friday.',
  when: [{ when: 'PUSHING', reason: 'Nobody looks before Monday.', check: 'Nobody works at weekends still.' }],
  unless: [],
  severity: 'UNTIDY',
  consequence: 'A weekend of red; revert it.',
  enforced: { by: 'reader' },
}
const numbers = (book: { laws: readonly { number: number }[] }) => {
  return book.laws.map((law) => {
    return law.number
  })
}

describe(withNewLaw.name, () => {
  it('should give a new law the next number and the date it is made, and leave the book it was given as it is', () => {
    const after = withNewLaw(LAW_BOOK, DRAFT, '2026-12-13')
    expect(numbers(after)).toEqual([1, 2, 3, 4, 5])
    expect(after.laws.at(-1)).toEqual({ ...DRAFT, number: 5, made: '2026-12-13' })
    expect(numbers(LAW_BOOK)).toEqual([1, 2, 3, 4])
  })

  it('should never give the number of a repealed law to another', () => {
    const repealed = withRepealedLaw(LAW_BOOK, 4, { on: '2026-12-13', why: 'no longer' })
    expect(withNewLaw(repealed, DRAFT, '2026-12-14').laws.at(-1)?.number).toBe(5)
    expect(withNewLaw({ whens: LAW_BOOK.whens, laws: [] }, DRAFT, '2026-12-14').laws[0]?.number).toBe(1)
  })

  it('should refuse a law that is not whole, or names a situation the book does not describe', () => {
    expect(() => {
      return withNewLaw(LAW_BOOK, { ...DRAFT, law: '' }, '2026-12-13')
    }).toThrow(/laws\[4\]\.law is not a text/)
    expect(() => {
      return withNewLaw(LAW_BOOK, { ...DRAFT, when: [{ when: 'FRIDAY', reason: 'r', check: 'c' }] }, '2026-12-13')
    }).toThrow(/is "FRIDAY", which is no situation of the book/)
  })
})

describe(withChangedLaw.name, () => {
  it('should say a standing law anew, keeping its number and the date it was made', () => {
    const after = withChangedLaw(LAW_BOOK, 2, DRAFT)
    expect(numbers(after)).toEqual([1, 2, 3, 4])
    expect(after.laws[1]).toEqual({ ...DRAFT, number: 2, made: LAW_BOOK.laws[1]!.made })
  })

  it('should refuse a number no law has, and a repealed law', () => {
    expect(() => {
      return withChangedLaw(LAW_BOOK, 9, DRAFT)
    }).toThrow(/no law has the number 9/)
    const repealed = withRepealedLaw(LAW_BOOK, 2, { on: '2026-12-13', why: 'no longer' })
    expect(() => {
      return withChangedLaw(repealed, 2, DRAFT)
    }).toThrow(/the law 2 was repealed on 2026-12-13: it stays as it is/)
  })
})

describe(withRepealedLaw.name, () => {
  it('should keep a repealed law in the book, with the date and why', () => {
    const after = withRepealedLaw(LAW_BOOK, 3, { on: '2026-12-13', why: 'no longer' })
    expect(numbers(after)).toEqual([1, 2, 3, 4])
    expect(after.laws[2]).toEqual({ ...LAW_BOOK.laws[2], repealed: { on: '2026-12-13', why: 'no longer' } })
  })

  it('should refuse to repeal a law twice, or with no reason', () => {
    const after = withRepealedLaw(LAW_BOOK, 3, { on: '2026-12-13', why: 'no longer' })
    expect(() => {
      return withRepealedLaw(after, 3, { on: '2026-12-14', why: 'again' })
    }).toThrow(/was repealed on 2026-12-13/)
    expect(() => {
      return withRepealedLaw(LAW_BOOK, 3, { on: '2026-12-13', why: '' })
    }).toThrow(/repealed\.why is not a text/)
  })
})

describe(withSituation.name, () => {
  it('should describe a new situation, or one anew, for a law to name', () => {
    const after = withSituation(LAW_BOOK, 'ON_A_FRIDAY', { what: 'It is Friday.', seenBy: 'the reader' })
    expect(Object.keys(after.whens)).toEqual([...Object.keys(LAW_BOOK.whens), 'ON_A_FRIDAY'])
    const anew = withSituation(after, 'ON_A_FRIDAY', { what: 'It is Friday afternoon.', seenBy: 'a hook' })
    expect(anew.whens.ON_A_FRIDAY).toEqual({ what: 'It is Friday afternoon.', seenBy: 'a hook' })
  })

  it('should refuse a name that is not in capitals, and a situation with no words', () => {
    expect(() => {
      return withSituation(LAW_BOOK, 'on friday', { what: 'x', seenBy: 'y' })
    }).toThrow(/named in capitals with underscores/)
    expect(() => {
      return withSituation(LAW_BOOK, 'ON_A_FRIDAY', { what: '', seenBy: 'y' })
    }).toThrow(/whens\.ON_A_FRIDAY\.what is not a text/)
  })
})
