import type { RepoConfig } from '../../../src/repo/config/RepoConfig'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'

describe('repo.config.ts', () => {
  describe('a name of a tag that no tag has', () => {
    const tagsOf = <Tag extends string>(tags: RepoConfig<Tag>['tags']) => {
      return tags
    }
    const filesOf = (query: RepoConfig<'a'>['tools']['eslint']['files']) => {
      return query
    }
    const configuredByOf = (names: RepoConfig<'a'>['tools']['vitest']['configuredBy']) => {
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
