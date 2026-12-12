import { LAW_BOOK } from './helpers/lawBook'
import { LAW_BOOK_FILE } from '../laws/lawBookFile'
import { checkedLawBook } from '../laws/lawBookFile'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'node:fs'
import { it } from 'vitest'
import { lawBookText } from '../laws/lawBookFile'
import path from 'node:path'
import { readLawBook } from '../laws/lawBookFile'
import { readLawsOrNone } from '../laws/lawBookFile'
import { useTempDir } from './helpers/useTempDir'

/** The book with one thing of its first law changed. */
const withFirstLaw = (over: Record<string, unknown>) => {
  const [first, ...rest] = LAW_BOOK.laws
  return { whens: LAW_BOOK.whens, laws: [{ ...first, ...over }, ...rest] }
}

describe(checkedLawBook.name, () => {
  it('should take a law book as it is, and leave out what is no field of one', () => {
    expect(checkedLawBook(LAW_BOOK)).toEqual(LAW_BOOK)
    expect(checkedLawBook({ ...LAW_BOOK, extra: 1 })).toEqual(LAW_BOOK)
    expect(checkedLawBook({ whens: {}, laws: [] })).toEqual({ whens: {}, laws: [] })
  })

  it('should take a repealed law, an unless with its reason, and a reminder with what gives it', () => {
    const book = withFirstLaw({
      repealed: { on: '2026-12-20', why: 'no longer' },
      unless: [{ when: 'PUSHING', reason: 'a reason' }, { when: 'PUBLISHING' }],
      enforced: { by: 'refusal', through: 'a hook' },
    })
    expect(checkedLawBook(book)).toEqual(book)
  })

  it.each([
    ['nothing', undefined, /the book is not an object/],
    ['no laws', { whens: {} }, /laws is not a list/],
    [
      'a situation with no words',
      { whens: { X: { what: '', seenBy: 'me' } }, laws: [] },
      /whens\.X\.what is not a text/,
    ],
    ['a law that is no object', { whens: {}, laws: ['a law'] }, /laws\[0\] is not an object/],
    ['a number that is none', withFirstLaw({ number: 0 }), /laws\[0\]\.number is not a whole number above zero/],
    ['no sentence', withFirstLaw({ law: ' ' }), /laws\[0\]\.law is not a text/],
    ['no situation', withFirstLaw({ when: [] }), /laws\[0\]\.when names no situation/],
    [
      'a situation the book does not describe',
      withFirstLaw({ when: [{ when: 'NOWHERE', reason: 'r', check: 'c' }] }),
      /laws\[0\]\.when\[0\]\.when is "NOWHERE", which is no situation of the book/,
    ],
    ['an unless that is no list', withFirstLaw({ unless: 'never' }), /laws\[0\]\.unless is not a list/],
    [
      'a severity that is none',
      withFirstLaw({ severity: 'BAD' }),
      /laws\[0\]\.severity is "BAD", not one of IRREVERSIBLE/,
    ],
    ['a keeper that is none', withFirstLaw({ enforced: { by: 'luck' } }), /laws\[0\]\.enforced\.by is "luck"/],
    ['a date that is none', withFirstLaw({ made: 'today' }), /laws\[0\]\.made is not a date, YYYY-MM-DD/],
    [
      'a repeal with no reason',
      withFirstLaw({ repealed: { on: '2026-12-20' } }),
      /laws\[0\]\.repealed\.why is not a text/,
    ],
    ['a number given twice', withFirstLaw({ number: 2 }), /laws gives the number 2 to two laws/],
  ])('should refuse %s, and name it by its place in the file', (_what, book, problem) => {
    expect(() => {
      return checkedLawBook(book)
    }).toThrow(problem)
  })
})

describe(readLawBook.name, () => {
  const root = useTempDir()
  const write = (text: string) => {
    fs.mkdirSync(path.join(root.path, '.claude'), { recursive: true })
    fs.writeFileSync(path.join(root.path, LAW_BOOK_FILE), text)
  }

  it('should read back the book its text was made of', () => {
    write(lawBookText(LAW_BOOK))
    expect(readLawBook(root.path)).toEqual(LAW_BOOK)
    expect(readLawsOrNone(root.path)).toEqual(LAW_BOOK.laws)
  })

  it('should give a checkout with no file no laws', () => {
    expect(readLawBook(root.path)).toEqual({ whens: {}, laws: [] })
  })

  it('should refuse a file that is not JSON or no law book, and give a hook no laws of it', () => {
    write('{ "laws": ')
    expect(() => {
      return readLawBook(root.path)
    }).toThrow(/\.claude\/laws\.json is not JSON/)
    expect(readLawsOrNone(root.path)).toEqual([])
    write('{ "whens": {}, "laws": {} }')
    expect(() => {
      return readLawBook(root.path)
    }).toThrow(/\.claude\/laws\.json: laws is not a list/)
  })
})
