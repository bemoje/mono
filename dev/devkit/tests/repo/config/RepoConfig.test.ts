import type { RepoConfig } from '../../../src/repo/config/RepoConfig'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'

describe('repo.config.ts', () => {
  describe('a name of a tag that no tag has', () => {
    const filesOf = (query: RepoConfig<'a'>['tools']['eslint']['files']) => {
      return query
    }
    const vitestFilesOf = (query: RepoConfig<'a'>['tools']['vitest']['files']) => {
      return query
    }
    const configuredByOf = (names: RepoConfig<'a'>['tools']['vitest']['configuredBy']) => {
      return names
    }

    it('should fail to typecheck in a query of the files of a tool, and not for a tag it declares or one that devkit provides', () => {
      expect(filesOf(['a', '!ignored'])).toEqual(['a', '!ignored'])
      // @ts-expect-error nope is declared by no tag, and devkit provides none of that name
      expect(filesOf(['nope'])).toEqual(['nope'])
    })

    it('should fail to typecheck in the files of vitest, and not for a tag it declares or one that devkit provides', () => {
      expect(vitestFilesOf(['a', '!ignored'])).toEqual(['a', '!ignored'])
      // @ts-expect-error nope is declared by no tag, and devkit provides none of that name
      expect(vitestFilesOf(['nope'])).toEqual(['nope'])
    })

    it('should fail to typecheck in configuredBy, and not for a tag it declares or one that devkit provides', () => {
      expect(configuredByOf(['a', 'lib'])).toEqual(['a', 'lib'])
      // @ts-expect-error nope is declared by no tag, and devkit provides none of that name
      expect(configuredByOf(['nope'])).toEqual(['nope'])
    })
  })
})
