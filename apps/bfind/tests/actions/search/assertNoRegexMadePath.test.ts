import { afterEach } from 'vitest'
import { assertNoRegexMadePath } from '../../../src/actions/search/assertNoRegexMadePath'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { givenOptions } from '../../helpers/givenOptions'
import { it } from 'vitest'
import { vi } from 'vitest'

describe(assertNoRegexMadePath.name, () => {
  afterEach(() => {
    return vi.unstubAllEnvs()
  })

  it('should throw in Git Bash only for a regex that is a Windows path, also after !', () => {
    vi.stubEnv('MSYSTEM', 'MINGW64')
    for (const regex of ['C:/x/i', 'd:/x', '!C:/x', '!!C:/x']) {
      expect(() => {
        return assertNoRegexMadePath(givenOptions('-t', 'ok', regex))
      }, regex).toThrow(`Git Bash made a regex a path: ${regex}.`)
    }
    expect(() => {
      return assertNoRegexMadePath(
        givenOptions('-t', '/x/i', '\\/x/i', '!\\/x/', 'a C:/x', '!x', '-g', 'C:/x', 'C:/y')
      )
    }).not.toThrow()
    expect(() => {
      return assertNoRegexMadePath(givenOptions())
    }).not.toThrow()
    expect(() => {
      return assertNoRegexMadePath(givenOptions('-r', 'C:/x'))
    }).toThrow('Git Bash made a regex a path: C:/x.')
    vi.stubEnv('MSYSTEM', undefined)
    expect(() => {
      return assertNoRegexMadePath(givenOptions('-t', 'C:/x', '!C:/x'))
    }).not.toThrow()
  })
})
