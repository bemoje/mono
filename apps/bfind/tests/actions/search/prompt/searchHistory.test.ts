import { SEARCH_HISTORY_FILEPATH } from '../../../../src/constants'
import { afterAll } from 'vitest'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'node:fs'
import { it } from 'vitest'
import { readSearchHistory } from '../../../../src/actions/search/prompt/searchHistory'
import { saveToSearchHistory } from '../../../../src/actions/search/prompt/searchHistory'
import { vi } from 'vitest'

const appData = await vi.hoisted(async () => {
  return (await import('../../../helpers/useTempAppData')).useTempAppData()
})

beforeEach(() => {
  return fs.rmSync(SEARCH_HISTORY_FILEPATH, { force: true })
})

describe(readSearchHistory.name, () => {
  it('should have nothing before anything is searched', () => {
    expect(readSearchHistory()).toEqual([])
  })

  it('should give what was searched, the last last', () => {
    saveToSearchHistory('src index')
    saveToSearchHistory('docs -f guide')
    expect(readSearchHistory()).toEqual(['src index', 'docs -f guide'])
  })
})

describe('an option that there is no longer', () => {
  it('should be left out of what was searched, and the rest stay as typed', () => {
    fs.writeFileSync(
      SEARCH_HISTORY_FILEPATH,
      `src -R\n--relative -t 'a  -R b'\n-f x --no-relative\n-r  Relative\n`
    )
    expect(readSearchHistory()).toEqual(['src', `-t 'a  -R b'`, '-f x', '-r  Relative'])
  })

  it('should leave a search of nothing where it was the whole search, which is the last one', () => {
    fs.writeFileSync(SEARCH_HISTORY_FILEPATH, 'src\n-R\n')
    expect(readSearchHistory()).toEqual(['src', ''])
  })
})

describe(saveToSearchHistory.name, () => {
  it('should save what was searched without the whitespace around it', () => {
    saveToSearchHistory('  src  index ')
    expect(readSearchHistory()).toEqual(['src  index'])
  })

  it('should not save a search of nothing', () => {
    saveToSearchHistory('')
    saveToSearchHistory(' \t ')
    expect(readSearchHistory()).toEqual([])
    expect(fs.existsSync(SEARCH_HISTORY_FILEPATH)).toBe(false)
  })

  it('should leave out a search with a line break, and keep the others', () => {
    saveToSearchHistory('one')
    saveToSearchHistory(`-f 'a\nb'`)
    saveToSearchHistory('two\n')
    expect(readSearchHistory()).toEqual(['one', 'two'])
  })

  it('should move a search that is made again to the end', () => {
    for (const input of ['one', 'two', 'three', ' one ']) {
      saveToSearchHistory(input)
    }
    expect(readSearchHistory()).toEqual(['two', 'three', 'one'])
  })

  it('should keep the last 1000 searches', () => {
    fs.writeFileSync(
      SEARCH_HISTORY_FILEPATH,
      Array.from({ length: 1000 }, (_, i) => {
        return `search ${i}\n`
      }).join('')
    )
    saveToSearchHistory('one more')
    const history = readSearchHistory()
    expect(history).toHaveLength(1000)
    expect([history[0], history.at(-1)]).toEqual(['search 1', 'one more'])
  })
})
