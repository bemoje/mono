import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { givenOptions } from '../../helpers/givenOptions'
import { searchCommand } from '../../helpers/searchCommand'
import { writeSearchWords } from '../../../src/actions/search/writeSearchWords'
import { vi } from 'vitest'

await vi.hoisted(async () => {
  return (await import('../../helpers/useTempAppData')).useTempAppData()
})

describe(writeSearchWords.name, () => {
  const wordsOf = (...words: string[]) => {
    return writeSearchWords(givenOptions(...words), searchCommand())
  }

  it('should write the globs without an option first, and each option by its long flag', () => {
    expect(wordsOf('-n', 'src', '-e', 'ts', '--', 'a b')).toEqual(['src', 'a b', '--line-numbers', '--ext', '.ts'])
  })

  it.each(['index', 'i', 'config', 'presets', 'search', 'files'])(
    'should name the search before a first glob that names a command, as %s',
    (name) => {
      expect(wordsOf('-a', '--', name)).toEqual(['search', name, '--absolute'])
    }
  )

  it('should leave such a glob where it is not the first', () => {
    expect(wordsOf('src', 'index')).toEqual(['src', 'index'])
    expect(wordsOf()).toEqual([])
  })
})
