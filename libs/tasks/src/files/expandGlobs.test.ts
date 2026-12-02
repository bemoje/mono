import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expandGlobs } from './expandGlobs'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import os from 'node:os'
import upath from 'upath'

describe(expandGlobs.name, () => {
  let base: string
  let root: string
  const write = (...files: string[]) => files.forEach((file) => fs.outputFileSync(upath.join(base, file), file))

  beforeEach(() => {
    base = upath.normalize(fs.mkdtempSync(upath.join(os.tmpdir(), 'expand-globs-')))
    root = upath.join(base, 'root')
    write(
      'root/.prettierrc',
      'root/a/1.ts',
      'root/a/2.ts',
      'root/a/2.d.ts',
      'root/a/node_modules/x/3.ts',
      'root/.git/4.ts',
      'root/b/5.ts',
      'outside/6.ts'
    )
  })
  afterEach(() => {
    fs.removeSync(base)
  })

  it('should give the files from the root, sorted, with forward slashes', async () => {
    expect(await expandGlobs(['b/**', 'a/*.ts'], { root })).toEqual(['a/1.ts', 'a/2.d.ts', 'a/2.ts', 'b/5.ts'])
  })

  it('should take a root with backslashes, and give each file once', async () => {
    expect(
      await expandGlobs(['a/1.ts', 'a/*.ts', 'a/1.*'], { root: upath.toUnix(root).replaceAll('/', '\\') })
    ).toEqual(['a/1.ts', 'a/2.d.ts', 'a/2.ts'])
  })

  it('should give files that begin with a dot, and no folders', async () => {
    expect(await expandGlobs(['*'], { root })).toEqual(['.prettierrc'])
  })

  it('should exclude the files of a glob with a leading !', async () => {
    expect(await expandGlobs(['**/*.ts', '!**/*.d.ts', '!b/**'], { root })).toEqual(['a/1.ts', 'a/2.ts'])
  })

  it('should leave out node_modules and .git by default', async () => {
    expect(await expandGlobs(['**/3.ts', '**/4.ts'], { root })).toEqual([])
  })

  it('should leave out what the ignore list of the run names, instead of the default', async () => {
    expect(await expandGlobs(['**/*.ts'], { root, ignore: ['a/**'] })).toEqual(['.git/4.ts', 'b/5.ts'])
  })

  it('should give a file outside the root as an absolute path', async () => {
    const outside = upath.join(base, 'outside/6.ts')
    expect(await expandGlobs([upath.join(base, 'outside/*.ts')], { root })).toEqual([outside])
    expect(await expandGlobs(['../outside/*.ts'], { root })).toEqual([outside])
  })

  it('should give a file inside the root from the root, also when its glob is absolute', async () => {
    expect(await expandGlobs([upath.join(root, 'b/*.ts')], { root })).toEqual(['b/5.ts'])
  })

  it('should give nothing for no globs, or only excluding ones', async () => {
    expect(await expandGlobs([], { root })).toEqual([])
    expect(await expandGlobs(['!a/**'], { root })).toEqual([])
  })
})
