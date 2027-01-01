import { afterEach } from 'vitest'
import { assertSavableSearch } from '../../../src/actions/search/assertSavableSearch'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { givenOptions } from '../../helpers/givenOptions'
import { it } from 'vitest'
import { vi } from 'vitest'

await vi.hoisted(async () => {
  return (await import('../../helpers/useTempAppData')).useTempAppData()
})

describe(assertSavableSearch.name, () => {
  afterEach(() => {
    return vi.unstubAllEnvs()
  })

  it('should take options that a search takes, the later of two numbers', () => {
    expect(() => {
      return assertSavableSearch(givenOptions('--max-prompt-results', '2.5', '--max-prompt-results', '3'))
    }).not.toThrow()
  })

  it('should throw for a number that its option refuses, and for a regex that Git Bash made a path', () => {
    expect(() => {
      return assertSavableSearch(givenOptions('--max-prompt-results', '2.5'))
    }).toThrow('takes a whole number')
    vi.stubEnv('MSYSTEM', 'MINGW64')
    expect(() => {
      return assertSavableSearch(givenOptions('-t', 'C:/x'))
    }).toThrow('Git Bash made a regex a path')
  })
})
