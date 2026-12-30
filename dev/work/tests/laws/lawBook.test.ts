import { LAWS_TEXT_FILE } from '../../src/laws/lawsText'
import { LAW_BOOK } from '../helpers/fixtures'
import { LAW_BOOK_FILE } from '../../src/laws/lawBookFile'
import { checkedLawBook } from '../../src/laws/lawBookFile'
import { citationProblems } from '../../src/laws/lawCitations'
import { describe } from 'vitest'
import { nextLawNumber } from '../../src/laws/lawBook'
import { expect } from 'vitest'
import { format } from 'prettier'
import fs from 'node:fs'
import { it } from 'vitest'
import { lawsHoldingIn } from '../../src/laws/lawReminders'
import { lawsFileText } from '../../src/laws/lawsText'
import { messageOf } from '../helpers/assertions'
import path from 'node:path'
import { readLawBook } from '../../src/laws/lawBookFile'
import { saveLawBook } from '../../src/laws/saveLawBook'
import { useTempRepo } from '../helpers/tempRepo'
import { withChangedLaw } from '../../src/laws/lawEdits'
import { withRepealedLaw } from '../../src/laws/lawEdits'

const repo = useTempRepo()
const [first, second] = LAW_BOOK.laws
const draft = { ...first, law: 'Be kind.' }
const bookRepealing = (number: number) => {
  return withRepealedLaw(LAW_BOOK, number, { on: '2026-12-13', why: 'old' })
}

describe(checkedLawBook.name, () => {
  it('takes a law book as it is, and refuses what is not one, naming it by its place', () => {
    expect(checkedLawBook(bookRepealing(1)).laws[0]?.repealed?.why).toBe('old')
    const lawWith = (change: object) => {
      return { ...LAW_BOOK, laws: [{ ...first, ...change }] }
    }
    const cases: [unknown, string][] = [
      [lawWith({ severity: 'BAD' }), 'laws[0].severity'],
      [lawWith({ when: [] }), 'laws[0].when names no situation'],
      [lawWith({ when: [{ ...first.when[0], when: 'NOPE' }] }), 'no situation of the book'],
      [lawWith({ made: 'yesterday' }), 'laws[0].made'],
      [{ ...LAW_BOOK, laws: [first, first] }, 'number 1 to two laws'],
      [5, 'is not an object'],
    ]
    for (const [book, message] of cases) {
      expect(messageOf(checkedLawBook, book)).toContain(message)
    }
    expect(messageOf(checkedLawBook, lawWith({ enforced: 'x' }))).toBe(
      '.claude/laws.json: laws[0].enforced is not an object'
    )
  })
})

describe(saveLawBook.name, () => {
  it('writes the book, read back as it was, and the laws text made from it', async () => {
    expect(readLawBook(repo.path)).toEqual({ whens: {}, laws: [] })
    await saveLawBook(repo.path, LAW_BOOK)
    expect(readLawBook(repo.path)).toEqual(LAW_BOOK)
    const made = fs.readFileSync(path.join(repo.path, LAWS_TEXT_FILE), 'utf8')
    expect(made).toBe(await format(lawsFileText(LAW_BOOK), { filepath: path.join(repo.path, LAWS_TEXT_FILE) }))
    expect(made).toContain('**LAW-2. Never force a push.** `IRREVERSIBLE`')
  })

  it('writes neither the book nor the laws text for a book that is none', async () => {
    // A severity that is none is wrong on purpose: the cast gets it past the compiler
    const bad = { ...first, severity: 'x' as never }
    await expect(saveLawBook(repo.path, { ...LAW_BOOK, laws: [bad] })).rejects.toThrow('severity')
    expect(fs.existsSync(path.join(repo.path, LAW_BOOK_FILE))).toBe(false)
    expect(fs.existsSync(path.join(repo.path, LAWS_TEXT_FILE))).toBe(false)
  })
})

describe(withChangedLaw.name, () => {
  it('keeps the number and the day made; a repealed or unknown law is refused', () => {
    expect(withChangedLaw(LAW_BOOK, 2, draft).laws[1]).toMatchObject({
      number: 2,
      made: '2026-12-12',
      law: 'Be kind.',
    })
    expect(messageOf(withChangedLaw, LAW_BOOK, 9, draft)).toContain('no law has the number 9')
    expect(messageOf(withChangedLaw, bookRepealing(1), 1, draft)).toContain('was repealed')
  })
})

describe(withRepealedLaw.name, () => {
  it('refuses a law repealed already, and a repeal with no reason', () => {
    expect(messageOf(withRepealedLaw, bookRepealing(1), 1, { on: '2026-12-14', why: 'again' })).toContain(
      'was repealed'
    )
    expect(messageOf(withRepealedLaw, LAW_BOOK, 1, { on: '2026-12-14', why: ' ' })).toContain('why')
  })
})

describe(nextLawNumber.name, () => {
  it('gives one more than the highest, a repealed law counted, and 1 of no law', () => {
    expect([nextLawNumber(bookRepealing(2).laws), nextLawNumber([])]).toEqual([3, 1])
  })
})

describe(citationProblems.name, () => {
  it('names a law that does not exist and one repealed', () => {
    const files = [{ file: 'a.md', text: 'LAW-1 LAW-2 LAW-9' }]
    expect(citationProblems(files, bookRepealing(2).laws)).toEqual([
      'a.md: LAW-2 was repealed on 2026-12-13: old',
      'a.md: LAW-9 does not exist',
    ])
  })
})

describe(lawsHoldingIn.name, () => {
  it('prints the standing laws that hold in a situation, not a repealed law or one whose unless names it', () => {
    expect(lawsHoldingIn('PUSHING', LAW_BOOK)).toContain('LAW-2')
    expect(lawsHoldingIn('NOWHERE', LAW_BOOK)).toBe('')
    expect(lawsHoldingIn('USING_A_LAW', bookRepealing(1))).toBe('')
    expect(lawsHoldingIn('USING_A_LAW', { ...LAW_BOOK, laws: [second] })).toBe('')
  })
})
