import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { diskCaseOf } from './diskCaseOf'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import os from 'node:os'
import upath from 'upath'

/** The file system of the temp folder finds a path whatever its case (Windows, macOS). */
const isCaseInsensitiveFs = fs.existsSync(os.tmpdir().toUpperCase()) && fs.existsSync(os.tmpdir().toLowerCase())

describe(diskCaseOf.name, () => {
  let base: string
  let root: string

  beforeEach(() => {
    base = upath.normalize(fs.mkdtempSync(upath.join(os.tmpdir(), 'disk-case-')))
    root = upath.join(base, 'root')
    fs.outputFileSync(upath.join(root, 'Src/Foo.ts'), '')
    fs.outputFileSync(upath.join(base, 'Outside/Bar.ts'), '')
  })
  afterEach(() => {
    fs.removeSync(base)
  })

  it.runIf(isCaseInsensitiveFs)('should give a path in the case it has on disk, from the root or absolute', () => {
    const diskCase = diskCaseOf(root)
    expect(diskCase('src/foo.TS')).toBe('Src/Foo.ts')
    expect(diskCase(upath.join(root, 'SRC/FOO.ts'))).toBe('Src/Foo.ts')
    expect(diskCase(upath.join(base, 'outside/bar.ts'))).toBe(upath.join(base, 'Outside/Bar.ts'))
    expect(diskCase('src/gone/Here.ts')).toBe('Src/gone/Here.ts')
  })

  it('should give a path as it is, from the root, where case counts', () => {
    const notThere = upath.join(base, 'not-there')
    expect(diskCaseOf(notThere)(upath.join(notThere, 'src/foo.TS'))).toBe('src/foo.TS')
  })
})
