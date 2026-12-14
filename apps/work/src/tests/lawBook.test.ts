import { LAWS_TEXT_FILE } from '../laws/lawsText'
import { LAW_BOOK } from './helpers/fixtures'
import { LAW_BOOK_FILE } from '../laws/lawBookFile'
import { checkedLawBook } from '../laws/lawBookFile'
import { checkedLawDraft } from '../laws/lawBookFile'
import { citationProblems } from '../laws/lawCitations'
import { citedLawNumbers } from '../laws/lawCitations'
import { describe } from 'vitest'
import { highestLawNumber } from '../laws/lawBook'
import { nextLawNumber } from '../laws/lawBook'
import { expect } from 'vitest'
import { format } from 'prettier'
import fs from 'node:fs'
import { it } from 'vitest'
import { lawsHoldingIn } from '../laws/lawReminders'
import { lawsFileText } from '../laws/lawsText'
import { messageOf } from './helpers/assertions'
import { paperCitationProblems } from '../laws/lawCitations'
import path from 'node:path'
import { readLawBook } from '../laws/lawBookFile'
import { saveLawBook } from '../laws/saveLawBook'
import { useTempRepo } from './helpers/tempRepo'
import { withChangedLaw } from '../laws/lawEdits'
import { withRepealedLaw } from '../laws/lawEdits'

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

describe(checkedLawDraft.name, () => {
  it('names the field of the draft that is missing or wrong by the rules of the book, not the book', () => {
    const { number: _number, made: _made, ...whole } = first
    expect(checkedLawDraft(whole, LAW_BOOK.whens)).toEqual(whole)
    const cases: [object, string][] = [
      [{ law: 'Be kind.' }, 'when is missing'],
      [{ ...whole, enforced: undefined }, 'enforced is missing'],
      [{ ...whole, when: [{ ...whole.when[0], check: ' ' }] }, 'when[0].check is not a text'],
      [{ ...whole, severity: 'BAD' }, 'severity is "BAD", not one of IRREVERSIBLE, COSTLY, UNTIDY'],
    ]
    for (const [input, message] of cases) {
      expect(messageOf(checkedLawDraft, input, LAW_BOOK.whens)).toBe(message)
    }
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

describe(highestLawNumber.name, () => {
  it('counts a repealed law too, and is 0 of no law', () => {
    expect([highestLawNumber(bookRepealing(2).laws), highestLawNumber([])]).toEqual([2, 0])
  })
})

describe(nextLawNumber.name, () => {
  it('gives one more than the highest, a repealed law counted, and 1 of no law', () => {
    expect([nextLawNumber(bookRepealing(2).laws), nextLawNumber([])]).toEqual([3, 1])
  })
})

describe(citedLawNumbers.name, () => {
  it('reads whole numbers after the word, once each', () => {
    expect(citedLawNumbers('LAW-2, LAW-10 and LAW-2; LAW-x, XLAW-3, LAW-4a, law-5')).toEqual([2, 10])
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

describe(paperCitationProblems.name, () => {
  it('names a law that does not exist by its line, and skips a sentence that says there is no such law', () => {
    const paper = [{ file: 'p.md', text: 'Lean on LAW-9 here. There is no such law as LAW-8.\nLAW-1 stands.' }]
    expect(paperCitationProblems(paper, LAW_BOOK.laws)).toEqual(['p.md:1: LAW-9 does not exist'])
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
