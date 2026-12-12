import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expandGlobs } from '../expandGlobs'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import os from 'node:os'
import upath from 'upath'

/** The file system of the temp folder finds a path whatever its case (Windows, macOS). */
const isCaseInsensitiveFs = fs.existsSync(os.tmpdir().toUpperCase()) && fs.existsSync(os.tmpdir().toLowerCase())

describe(expandGlobs.name, () => {
  let base: string
  let root: string
  const write = (...files: string[]) => {
    return files.forEach((file) => {
      return fs.outputFileSync(upath.join(base, file), file)
    })
  }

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

  it('should take a glob that names a folder as everything in it, also to exclude', async () => {
    expect(await expandGlobs(['a', 'b/'], { root })).toEqual(['a/1.ts', 'a/2.d.ts', 'a/2.ts', 'b/5.ts'])
    expect(await expandGlobs(['**/*.ts', '!a'], { root })).toEqual(['b/5.ts'])
  })

  it.runIf(isCaseInsensitiveFs)(
    'should match without case where the file system does, and give each file once, as the disk has it',
    async () => {
      write('root/Src/Deep/Foo.ts')
      expect(await expandGlobs(['SRC/deep/foo.ts', 'src/**', 'Src/Deep/*.TS'], { root })).toEqual([
        'Src/Deep/Foo.ts',
      ])
      expect(await expandGlobs(['A/1.TS', '!a/1.ts'], { root })).toEqual([])
    }
  )
})
