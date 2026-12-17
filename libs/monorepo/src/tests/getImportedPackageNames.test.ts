import { describe } from 'vitest'
import { expect } from 'vitest'
import { getImportedPackageNames } from '../getImportedPackageNames'
import { it } from 'vitest'
import { vi } from 'vitest'

// dependency-cruiser takes seconds to load when every test file runs at once
describe(getImportedPackageNames.name, { timeout: 60_000 }, () => {
  const dir = '/repo/libs/a'

  it('should name nothing for no files', async () => {
    expect(await getImportedPackageNames([], dir)).toEqual([])
  })

  it('should throw if dependency-cruiser returns its result as text', async () => {
    vi.doMock('dependency-cruiser', async (importOriginal) => {
      return {
        ...(await importOriginal<typeof import('dependency-cruiser')>()),
        cruise: async () => {
          return { output: 'text', exitCode: 0 }
        },
      }
    })
    try {
      await expect(getImportedPackageNames(['dist/lib/index.js'], dir)).rejects.toThrow(
        'Expected dependency-cruiser to return its result as an object.'
      )
    } finally {
      vi.doUnmock('dependency-cruiser')
    }
  })
})
