// @reads package.json libs/*/package.json

import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getLibDirnames } from './getLibDirnames'
import { getRepoRootDirpath } from '../util/getRepoRootDirpath'
import { it } from 'vitest'
import upath from 'upath'

describe(getLibDirnames.name, () => {
  it('should name the workspaces in libs, and nothing from apps', () => {
    const dirnames = getLibDirnames()
    expect(dirnames).toContain('monorepo')
    expect(dirnames).toContain('string')
    expect(dirnames).not.toContain('devkit')
  })

  it('should name only folders that have a package.json', () => {
    const libs = upath.join(getRepoRootDirpath(), 'libs')
    for (const dirname of getLibDirnames()) {
      expect(fs.existsSync(upath.join(libs, dirname, 'package.json'))).toBe(true)
    }
  })
})
