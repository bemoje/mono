import { afterAll } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getReadmeFiles } from '../lib/getReadmeFiles'
import { it } from 'vitest'
import os from 'node:os'
import upath from 'upath'

describe(getReadmeFiles.name, () => {
  const root = upath.normalize(fs.mkdtempSync(upath.join(os.tmpdir(), 'get-readme-files-')))
  afterAll(() => {
    return fs.removeSync(root)
  })
  fs.outputJsonSync(upath.join(root, 'package.json'), { workspaces: ['libs/*', 'tools'] })
  fs.outputJsonSync(upath.join(root, 'libs/a/package.json'), { name: 'a' })
  fs.outputFileSync(upath.join(root, 'libs/a/README.md'), '# a\n')
  fs.outputJsonSync(upath.join(root, 'libs/b/package.json'), { name: 'b' })
  fs.outputJsonSync(upath.join(root, 'tools/package.json'), { name: 'tools' })
  fs.outputFileSync(upath.join(root, 'tools/README.md'), '# tools\n')

  it("should give the root's README, and that of every workspace that has one, wherever the workspaces are", () => {
    expect(getReadmeFiles(root)).toEqual(['README.md', 'libs/a/README.md', 'tools/README.md'])
  })
})
