import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { loadDependencyCruiser } from './loadDependencyCruiser'
import { vi } from 'vitest'

describe(loadDependencyCruiser.name, () => {
  afterEach(() => {
    return vi.doUnmock('dependency-cruiser')
  })

  it('should give dependency-cruiser where it can read TypeScript', async () => {
    const { cruise, getAvailableTranspilers } = await loadDependencyCruiser()
    expect(cruise).toBeTypeOf('function')
    expect(
      getAvailableTranspilers().find(({ name }) => {
        return name === 'typescript'
      })?.available
    ).toBe(true)
  })

  it('should throw where dependency-cruiser cannot read TypeScript, and say what is missing', async () => {
    vi.doMock('dependency-cruiser', () => {
      return {
        getAvailableTranspilers: () => {
          return [
            { name: 'javascript', available: true },
            { name: 'typescript', available: false },
          ]
        },
      }
    })
    await expect(loadDependencyCruiser()).rejects.toThrow(
      'dependency-cruiser cannot read TypeScript files: the "typescript" package is not installed where dependency-cruiser is.'
    )
  })

  it('should throw where dependency-cruiser does not know TypeScript at all', async () => {
    vi.doMock('dependency-cruiser', () => {
      return {
        getAvailableTranspilers: () => {
          return []
        },
      }
    })
    await expect(loadDependencyCruiser()).rejects.toThrow('dependency-cruiser cannot read TypeScript files')
  })
})
