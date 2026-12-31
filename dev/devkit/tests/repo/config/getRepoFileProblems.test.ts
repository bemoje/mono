import type { ConfigProblem } from '../../../src/repo/config/ConfigProblem'
import { defineTags } from '@bemoje/tags/defineTags'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { getRepoFileProblems } from '../../../src/repo/config/getRepoFileProblems'
import { it } from 'vitest'
import { vi } from 'vitest'

const HELD = ['a.config.ts', 'libs/a/src/index.ts', 'libs/a/src/old.temp.ts'] as const

vi.mock('../../../src/repo/files/listRepoFiles', () => {
  return {
    listRepoFiles: ({ isHeld = false } = {}) => {
      return isHeld ? HELD : [...HELD, 'libs/a/tests/new.test.ts']
    },
  }
})

describe(getRepoFileProblems.name, () => {
  const placeholders = { lib: ['libs/a'], app: [] }
  const keysOfProblems = (tags: Record<string, string | string[]>) => {
    return getRepoFileProblems({ tags }, { tags: defineTags({ none: 'none' }), placeholders }).map(({ key }) => {
      return key
    })
  }

  it('should find a file that git holds and that is tagged temp', () => {
    const tags = defineTags({ temp: '**/*.temp.*' })
    expect(getRepoFileProblems({ tags: {} }, { tags, placeholders })).toEqual([
      expect.objectContaining({ file: 'libs/a/src/old.temp.ts', key: 'temp' }),
    ])
  })

  it('should find a place that holds no file: a path, a glob with a wildcard or a placeholder, and one with a ! in front', () => {
    expect(
      keysOfProblems({
        path: ['a.config.ts', 'gone.config.ts'],
        wildcard: 'gone/**',
        placeholder: '<lib>/gone/**',
        excluded: ['<lib>/src/**', '!<lib>/src/gone/*'],
      })
    ).toEqual(['tags.path', 'tags.wildcard', 'tags.placeholder', 'tags.excluded'])
  })

  it('should find nothing for a place with a file, also one git does not hold yet, a name anywhere, or a placeholder with no directory', () => {
    expect(
      keysOfProblems({
        path: 'a.config.ts',
        places: ['<lib>/src/**', '!<lib>/src/index.ts', '<lib>/tests/**'],
        anywhere: ['**/*.gone', '!**/*.gone'],
        noDirectory: '<app>/src/**',
      })
    ).toEqual([])
  })

  it('should give problems', () => {
    expectTypeOf(getRepoFileProblems).returns.toEqualTypeOf<ConfigProblem[]>()
  })
})
