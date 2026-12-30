import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { loadRepoGlobs } from '../../../src/repo/config/loadRepoGlobs'
import { vi } from 'vitest'

vi.mock('../../../src/repo/config/getRepoTags', () => {
  return {
    getRepoTags: () => {
      return { tags: {}, readFrom: { workspace: ['package.json'] }, placeholders: {}, problems: [] }
    },
  }
})
// A tag of the repo config, which devkit reads from no file
vi.mock('@bemoje/tags/tagsReachedBy', () => {
  return {
    tagsReachedBy: () => {
      return ['constructor', 'workspace']
    },
  }
})
vi.mock('@bemoje/tags/globsOf', () => {
  return {
    globsOf: () => {
      return { ok: true, include: [], exclude: [] }
    },
  }
})
vi.mock('../../../src/repo/config/readTestReads', () => {
  return {
    readTestReads: async () => {
      return { testReads: {}, problems: [] }
    },
  }
})
vi.mock('../../../src/repo/workspaces/getRepoRootDirpath', () => {
  return {
    getRepoRootDirpath: () => {
      return '/nowhere'
    },
  }
})

describe(loadRepoGlobs.name, () => {
  it('should read no file for a tag named as a property of every object', async () => {
    const { tests } = await loadRepoGlobs()
    expect(tests.config).toContain('package.json')
    expect(
      tests.config.filter((glob) => {
        return typeof glob !== 'string'
      })
    ).toEqual([])
  })
})
