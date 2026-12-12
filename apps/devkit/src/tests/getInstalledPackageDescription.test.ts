// The package.json of an installed package, which yarn.lock stands for
// @reads yarn.lock

import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getInstalledPackageDescription } from '../lib/getInstalledPackageDescription'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { it } from 'vitest'
import os from 'node:os'
import { runProgram } from '@bemoje/run/runProgram'
import { runProgramSync } from '@bemoje/run/runProgramSync'
import upath from 'upath'
import { vi } from 'vitest'

// No program is started: npm is not asked
vi.mock('@bemoje/run/runProgram', () => {
  return {
    runProgram: vi.fn(),
  }
})
vi.mock('@bemoje/run/runProgramSync', () => {
  return { runProgramSync: vi.fn() }
})

describe(getInstalledPackageDescription.name, () => {
  it('should read the description from the installed package, without asking npm', () => {
    expect(getInstalledPackageDescription('upath', getRepoRootDirpath())).toMatch(/path/i)
    expect(runProgram).not.toHaveBeenCalled()
    expect(runProgramSync).not.toHaveBeenCalled()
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
      expect(() => {
        return getInstalledPackageDescription('missing', root)
      }).toThrow('missing is not installed in')
    } finally {
      fs.removeSync(root)
    }
  })
})
