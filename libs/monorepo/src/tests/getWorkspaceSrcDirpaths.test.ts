import { Workspace } from '../Workspace'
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
      const workspace = (path: string) => {
        return new Workspace({ path, root, packageJson: { name: path } })
      }
      expect(getWorkspaceSrcDirpaths([workspace('libs/a'), workspace('libs/b')])).toEqual(['libs/a/src'])
    } finally {
      fs.removeSync(root)
    }
  })
})
