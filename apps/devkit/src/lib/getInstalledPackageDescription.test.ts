// The package.json of an installed package, which yarn.lock stands for
// @reads yarn.lock

import cp from 'node:child_process'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getInstalledPackageDescription } from './getInstalledPackageDescription'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { it } from 'vitest'
import os from 'node:os'
import upath from 'upath'
import { vi } from 'vitest'

describe(getInstalledPackageDescription.name, () => {
  it('should read the description from the installed package, without asking npm', () => {
    const exec = vi.spyOn(cp, 'exec')
    const execSync = vi.spyOn(cp, 'execSync')
    try {
      expect(getInstalledPackageDescription('upath', getRepoRootDirpath())).toMatch(/path/i)
      expect(exec).not.toHaveBeenCalled()
      expect(execSync).not.toHaveBeenCalled()
    } finally {
      vi.restoreAllMocks()
    }
  })

  it('should give the first line of the description, and nothing for a package without one', () => {
    const root = fs.mkdtempSync(upath.join(os.tmpdir(), 'installed-description-'))
    try {
      fs.outputJsonSync(upath.join(root, 'node_modules/two-lines/package.json'), {
        description: ' First.\nSecond.',
      })
      fs.outputJsonSync(upath.join(root, 'node_modules/@scope/none/package.json'), {})
      expect(getInstalledPackageDescription('two-lines', root)).toBe('First.')
      expect(getInstalledPackageDescription('@scope/none', root)).toBe('')
      expect(() => getInstalledPackageDescription('missing', root)).toThrow('missing is not installed in')
    } finally {
      fs.removeSync(root)
    }
  })
})
