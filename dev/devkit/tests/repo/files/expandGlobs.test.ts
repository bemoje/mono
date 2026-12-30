import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { expandGlobs } from '../../../src/repo/files/expandGlobs'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { glob } from 'glob'
import { isCaseInsensitive } from '../../../src/repo/files/isCaseInsensitive'
import { it } from 'vitest'
import upath from 'upath'
import { vi } from 'vitest'

vi.mock('glob', async (importOriginal) => {
  return { ...(await importOriginal<typeof import('glob')>()), glob: vi.fn() }
})
vi.mock('../../../src/repo/files/isCaseInsensitive', () => {
  return {
    isCaseInsensitive: vi.fn(() => {
      return false
    }),
  }
})
vi.mock('fs-extra', () => {
  return { default: { readdirSync: vi.fn() } }
})

const root = upath.resolve('/repo/root')

/** What glob finds: absolute, with backslashes as it gives them on Windows. */
function globFinds(...files: string[]) {
  vi.mocked(glob).mockResolvedValue(
    files.map((file) => {
      return upath.resolve(root, file).replaceAll('/', '\\')
    })
  )
}

/** What expandGlobs asked glob for: the patterns and the options. */
function askedOf() {
  const [patterns, options] = vi.mocked(glob).mock.calls[0]
  return { patterns, options: options! }
}

describe(expandGlobs.name, () => {
  afterEach(() => {
    vi.resetAllMocks()
  })

  it('should give the files from the root, sorted, with forward slashes', async () => {
    globFinds('b/5.ts', 'a/2.ts', 'a/1.ts')
    expect(await expandGlobs(['b/**', 'a/*.ts'], { root })).toEqual(['a/1.ts', 'a/2.ts', 'b/5.ts'])
    expect(askedOf().options).toMatchObject({ cwd: root, absolute: true })
  })

  it('should take a root with backslashes, and give each file once', async () => {
    globFinds('a/1.ts', 'a/1.ts')
    expect(await expandGlobs(['a/1.ts', 'a/*.ts'], { root: root.replaceAll('/', '\\') })).toEqual(['a/1.ts'])
    expect(askedOf().options.cwd).toBe(root)
  })

  it('should ask for files that begin with a dot, and for no directories', async () => {
    globFinds('.prettierrc')
    expect(await expandGlobs(['*'], { root })).toEqual(['.prettierrc'])
    expect(askedOf().options).toMatchObject({ dot: true, nodir: true })
  })

  it('should exclude the files of a glob with a leading !, and leave out node_modules and .git by default', async () => {
    globFinds()
    await expandGlobs(['**/*.ts', '!**/*.d.ts', '!b/**'], { root })
    expect(askedOf().patterns).toEqual(['**/*.ts'])
    expect(askedOf().options.ignore).toEqual(['**/node_modules/**', '**/.git/**', '**/*.d.ts', 'b/**'])
  })

  it('should leave out what the ignore list of the run names, instead of the default', async () => {
    globFinds()
    await expandGlobs(['**/*.ts', '!b/**'], { root, ignore: ['a/**'] })
    expect(askedOf().options.ignore).toEqual(['a/**', 'b/**'])
  })

  it('should give a file outside the root as an absolute path', async () => {
    globFinds('../outside/6.ts')
    expect(await expandGlobs(['../outside/*.ts'], { root })).toEqual([upath.resolve(root, '../outside/6.ts')])
  })

  it('should give a file inside the root from the root, also when its glob is absolute', async () => {
    globFinds('b/5.ts')
    expect(await expandGlobs([upath.join(root, 'b/*.ts')], { root })).toEqual(['b/5.ts'])
  })

  it('should give nothing for no globs, or only excluding ones, and not look', async () => {
    expect(await expandGlobs([], { root })).toEqual([])
    expect(await expandGlobs(['!a/**'], { root })).toEqual([])
    expect(glob).not.toHaveBeenCalled()
  })

  it('should take a glob that names a directory as everything in it, also to exclude', async () => {
    globFinds()
    await expandGlobs(['a', 'b/', './c\\d', '!e'], { root })
    expect(askedOf().patterns).toEqual(['a', 'a/**', 'b', 'b/**', 'c/d', 'c/d/**'])
    expect(askedOf().options.ignore).toEqual(['**/node_modules/**', '**/.git/**', 'e', 'e/**'])
  })

  it('should match without case where the file system does, and give each file once, as the disk has it', async () => {
    vi.mocked(isCaseInsensitive).mockReturnValue(true)
    vi.mocked(fs.readdirSync).mockImplementation(((directory: string) => {
      return directory === root ? ['Src'] : ['Foo.ts']
    }) as unknown as typeof fs.readdirSync)
    globFinds('src/foo.ts', 'Src/Foo.ts')
    expect(await expandGlobs(['SRC/foo.ts', 'Src/*.TS'], { root })).toEqual(['Src/Foo.ts'])
    expect(askedOf().options.nocase).toBe(true)
  })

  it('should match with case where the file system does', async () => {
    globFinds('src/foo.ts')
    expect(await expandGlobs(['src/foo.ts'], { root })).toEqual(['src/foo.ts'])
    expect(askedOf().options.nocase).toBe(false)
    expect(fs.readdirSync).not.toHaveBeenCalled()
  })
})
