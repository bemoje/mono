import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getWorkspaceSrcDirpaths } from '../getWorkspaceSrcDirpaths'
import { it } from 'vitest'
import os from 'node:os'
import upath from 'upath'

describe(getWorkspaceSrcDirpaths.name, () => {
  it('should give the src folders of the workspaces, those that are there', () => {
    const root = upath.normalize(fs.mkdtempSync(upath.join(os.tmpdir(), 'src-dirpaths-')))
    try {
      fs.ensureDirSync(upath.join(root, 'libs/a/src'))
      fs.ensureDirSync(upath.join(root, 'libs/b'))
      const workspace = (relativePath: string) => {
        return { path: upath.join(root, relativePath), relativePath }
      }
      expect(getWorkspaceSrcDirpaths([workspace('libs/a'), workspace('libs/b')])).toEqual([
        upath.join(root, 'libs/a/src'),
      ])
    } finally {
      fs.removeSync(root)
    }
  })
})
