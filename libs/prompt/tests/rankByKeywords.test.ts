import { afterAll } from 'vitest'
import { beforeAll } from 'vitest'
import colors from 'ansi-colors'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { rankByKeywords } from '../src/rankByKeywords'

describe(rankByKeywords.name, () => {
  const NAMES = ['apple pie', 'pineapple', 'Apple', 'cherry']
  const ranked = (term: string) => {
    return rankByKeywords(term, NAMES).map(({ name }) => {
      return colors.unstyle(name)
    })
  }

  const colorsWereEnabled = colors.enabled
  beforeAll(() => {
    colors.enabled = true
  })
  afterAll(() => {
    colors.enabled = colorsWereEnabled
  })

  it('should give every name as it is, with its index, for a term without keywords', () => {
    for (const term of ['', '   ', '!C']) {
      expect(rankByKeywords(term, NAMES)).toEqual(
        NAMES.map((name, index) => {
          return { index, name }
        })
      )
    }
  })

  it('should give the names with every keyword, a whole word first, then the start of one, then anywhere', () => {
    expect(ranked('apple')).toEqual(['apple pie', 'Apple', 'pineapple'])
    expect(ranked('pine')).toEqual(['pineapple'])
    expect(ranked('app pie')).toEqual(['apple pie'])
    expect(ranked('plum')).toEqual([])
  })

  it('should give the index of each name in the names', () => {
    expect(
      rankByKeywords('apple', NAMES).map(({ index }) => {
        return index
      })
    ).toEqual([0, 2, 1])
  })

  it('should take spaces only as what separates the keywords', () => {
    expect(ranked('  apple   ')).toEqual(ranked('apple'))
  })

  it('should highlight what matches: red for a whole word, magenta at its start, cyan elsewhere', () => {
    expect(rankByKeywords('apple', ['apple pie'])[0].name).toBe(`${colors.bold.red('apple')} pie`)
    expect(rankByKeywords('pi', ['apple pie'])[0].name).toBe(`apple ${colors.bold.magenta('pi')}e`)
    expect(rankByKeywords('ppl', ['apple'])[0].name).toBe(`a${colors.bold.cyan('ppl')}e`)
  })

  it('should match letter casing after the flag C, and take regular expressions after R', () => {
    expect(ranked('!C Apple')).toEqual(['Apple'])
    expect(ranked('!R ^ch')).toEqual(['cherry'])
    expect(ranked('!CR ^A')).toEqual(['Apple'])
  })

  it('should take a keyword that is not a valid regular expression literally', () => {
    expect(
      rankByKeywords('!R (', ['a (b']).map(({ index }) => {
        return index
      })
    ).toEqual([0])
  })
})
