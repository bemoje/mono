// @reads package.json

import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { enterRepoRoot } from '../lib/enterRepoRoot'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { it } from 'vitest'
import upath from 'upath'
import { vi } from 'vitest'

describe(enterRepoRoot.name, () => {
  afterEach(() => vi.restoreAllMocks())

  it('should make the repo root the current working directory, from a directory inside the repo', () => {
    const root = getRepoRootDirpath()
    const chdir = vi.spyOn(process, 'chdir').mockImplementation(() => {})
    vi.spyOn(process, 'cwd').mockReturnValue(upath.join(root, 'apps/devkit/src'))

    expect(enterRepoRoot()).toBe(root)
    expect(chdir).toHaveBeenCalledExactlyOnceWith(root)
  })

  it('should change nothing and return undefined outside a repo', () => {
    const chdir = vi.spyOn(process, 'chdir').mockImplementation(() => {})
    vi.spyOn(process, 'cwd').mockReturnValue(upath.join(getRepoRootDirpath(), 'no/repo/here'))
    vi.spyOn(fs, 'existsSync').mockReturnValue(false)

    expect(enterRepoRoot()).toBeUndefined()
    expect(chdir).not.toHaveBeenCalled()
  })
})
