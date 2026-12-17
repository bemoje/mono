import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getRepoRootDirpath } from '../getRepoRootDirpath'
import { it } from 'vitest'
import { vi } from 'vitest'

describe('getRepoRootDirpath', () => {
  afterEach(() => {
    return vi.restoreAllMocks()
  })

  it('should throw when no directory, from the given one and up, has such a package.json', () => {
    vi.spyOn(fs, 'existsSync').mockReturnValue(false)
    const from = '/repo/libs/a/src'
    expect(() => {
      return getRepoRootDirpath(from)
    }).toThrow(`No package.json with "workspaces" in ${from} or in a directory above it.`)
  })
})
