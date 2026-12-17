import type { RepoConfig } from '../types/RepoConfig'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import repo from '../../../../repo.config.ts'

describe('repo.config.ts', () => {
  it('should type each value as its literal: paths.cache is .cache, and the tag ts is **/*.{ts,tsx,mts,cts}', () => {
    expectTypeOf(repo.paths.cache).toEqualTypeOf<'.cache'>()
    expectTypeOf(repo.paths.caches.eslint).toEqualTypeOf<'.cache/eslint'>()
    expectTypeOf(repo.workspace.entry).toEqualTypeOf<{ readonly lib: 'index.ts'; readonly app: 'main.ts' }>()
    expectTypeOf(repo.kinds).toEqualTypeOf<{ readonly lib: 'libs'; readonly app: 'apps' }>()
    expectTypeOf(repo.tags.ts).toEqualTypeOf<'**/*.{ts,tsx,mts,cts}'>()
    expectTypeOf(repo.tools.typescript.checker).toEqualTypeOf<'vue-tsc'>()
    // @ts-expect-error the cache is the one name that it says, not any text
    expectTypeOf(repo.paths.cache).toEqualTypeOf<string>()
    expect(repo.paths.cache).toBe('.cache')
    expect(repo.tags.ts).toBe('**/*.{ts,tsx,mts,cts}')
  })

  describe('a name of a tag that no tag has', () => {
    const tagsOf = <Tag extends string>(tags: RepoConfig<Tag>['tags']) => {
      return tags
    }
    const filesOf = (query: RepoConfig<'a'>['tools']['eslint']['files']) => {
      return query
    }
    const configuredByOf = (names: RepoConfig<'a'>['tools']['typescript']['configuredBy']) => {
      return names
    }

    it('should fail to typecheck in any, and not for a tag it declares or one that devkit provides', () => {
      expect(tagsOf({ a: 'x', b: { any: ['a', 'ignored'] } })).toBeDefined()
      // @ts-expect-error nope is declared by no tag, and devkit provides none of that name
      expect(tagsOf({ a: { any: ['nope'] } })).toBeDefined()
    })

    it('should fail to typecheck in a query of the files of a tool, and not for a tag it declares or one that devkit provides', () => {
      expect(filesOf(['a', '!ignored'])).toEqual(['a', '!ignored'])
      // @ts-expect-error nope is declared by no tag, and devkit provides none of that name
      expect(filesOf(['nope'])).toEqual(['nope'])
    })

    it('should fail to typecheck in configuredBy, and not for a tag it declares or one that devkit provides', () => {
      expect(configuredByOf(['a', 'lib'])).toEqual(['a', 'lib'])
      // @ts-expect-error nope is declared by no tag, and devkit provides none of that name
      expect(configuredByOf(['nope'])).toEqual(['nope'])
    })
  })
})
