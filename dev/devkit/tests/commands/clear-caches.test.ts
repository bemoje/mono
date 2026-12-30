import { afterEach } from 'vitest'
import { clearCachesAction } from '../../src/commands/clear-caches'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import repo from '../../../../repo.config.ts'
import upath from 'upath'
import { vi } from 'vitest'

vi.mock('fs-extra', () => {
  return { default: { lstatSync: vi.fn(), remove: vi.fn() } }
})

describe(clearCachesAction.name, () => {
  afterEach(() => {
    vi.clearAllMocks()
  })

  it('should delete the cache directory that repo.config.ts names, and nothing else', async () => {
    await clearCachesAction()
    expect(fs.remove).toHaveBeenCalledExactlyOnceWith(upath.resolve(repo.root.cache))
  })
})
