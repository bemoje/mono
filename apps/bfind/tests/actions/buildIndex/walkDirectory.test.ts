import { onTestFinished } from 'vitest'
import type { IndexBuild } from '../../../src/actions/buildIndex/IndexBuild'
import { PathFilter } from '../../../src/actions/buildIndex/PathFilter'
import { afterAll } from 'vitest'
import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { failFsCall } from '../../helpers/failFsCall'
import fs from 'node:fs'
import { it } from 'vitest'
import { makeTempDir } from '../../helpers/makeTempDir'
import { sum } from 'es-toolkit/math/sum'
import { testSettings } from '../../helpers/testSettings'
import { vi } from 'vitest'
import { walkDirectory } from '../../../src/actions/buildIndex/walkDirectory'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'

describe(walkDirectory.name, () => {
  const root = makeTempDir('walkDirectory', {
    'a.ts': '',
    'Makefile': '',
    'src/b.TS': '',
    'src/deep/c.json': '',
    'src/deep/x.log': '',
    'node_modules/pkg/index.js': '',
    '.git/config': '',
  })
  fs.mkdirSync(`${root}/empty`)
  afterAll(() => {
    return removeWhenFree(root)
  })

  /** Walks a directory in a build of its own, and gives the build with what was logged. */
  async function walk(dirpath: string, settings: Partial<IndexBuild['settings']> = {}, counts = false) {
    const logged: string[] = []
    const log = (line: string) => {
      return logged.push(line)
    }
    const ofBuild = testSettings(settings)
    const build: IndexBuild = {
      settings: ofBuild,
      filter: new PathFilter(ofBuild, log),
      log,
      fspaths: [],
      fileExtensions: counts ? {} : undefined,
    }
    await walkDirectory(build, dirpath)
    return {
      build,
      logged,
      found: build.fspaths
        .map((fspath) => {
          return fspath.slice(root.length + 1)
        })
        .sort(),
    }
  }

  it('should add every file in the directory and below it, with forward slashes, and no directory', async () => {
    const { build, found } = await walk(root)
    expect(found).toEqual([
      '.git/config',
      'Makefile',
      'a.ts',
      'node_modules/pkg/index.js',
      'src/b.TS',
      'src/deep/c.json',
      'src/deep/x.log',
    ])
    expect(
      build.fspaths.every((fspath) => {
        return fspath.startsWith(`${root}/`)
      })
    ).toBe(true)
  })

  it('should add to what the build has found already', async () => {
    const { build } = await walk(`${root}/src/deep`)
    await walkDirectory(build, `${root}/.git`)
    expect(
      build.fspaths
        .map((fspath) => {
          return fspath.slice(root.length + 1)
        })
        .sort()
    ).toEqual(['.git/config', 'src/deep/c.json', 'src/deep/x.log'])
  })

  it('should not walk a directory that is ignored, with or without a dot in its name', async () => {
    const { found } = await walk(root, { ignoreDirnamesGlob: ['.git', 'node_modules', 'deep'] })
    expect(found).toEqual(['Makefile', 'a.ts', 'src/b.TS'])
  })

  it('should not add a file that is ignored', async () => {
    const { found } = await walk(root, {
      ignoreFilenamesGlob: ['*.log', 'Makefile'],
      ignoreFileExtensionsGlob: ['js'],
    })
    expect(found).toEqual(['.git/config', 'a.ts', 'src/b.TS', 'src/deep/c.json'])
  })

  it('should add nothing when the directory itself is ignored', async () => {
    const { found } = await walk(`${root}/src`, { ignoreDirnamesGlob: ['src'] })
    expect(found).toEqual([])
  })

  it('should count the extensions only in a build that counts them', async () => {
    expect((await walk(root)).build.fileExtensions).toBeUndefined()
    expect((await walk(root, {}, true)).build.fileExtensions).toEqual({
      '': 2,
      '.ts': 2,
      '.js': 1,
      '.json': 1,
      '.log': 1,
    })
  })

  it('should add each name of a file that has two, in different directories', async () => {
    const twice = makeTempDir('walkDirectory-hardlink', { 'a/f.txt': '' })
    fs.mkdirSync(`${twice}/b`)
    fs.linkSync(`${twice}/a/f.txt`, `${twice}/b/f.txt`)
    const { build } = await walk(twice)
    expect(build.fspaths.sort()).toEqual([`${twice}/a/f.txt`, `${twice}/b/f.txt`])
    fs.rmSync(twice, { recursive: true, force: true })
  })

  describe('a directory within itself', () => {
    const mounted = makeTempDir('walkDirectory-mount', { 'self/a': '', 'self/lib/self/b': '' })
    afterAll(() => {
      return fs.rmSync(mounted, { recursive: true, force: true })
    })
    afterEach(() => {
      return vi.restoreAllMocks()
    })

    /** Makes a stat of a directory named `self` answer as given, as one that is mounted inside itself. */
    const statOfSelf = (answer: () => object) => {
      const statSync = fs.statSync as (...args: unknown[]) => unknown
      vi.spyOn(fs, 'statSync').mockImplementation(((fspath: string, ...rest: unknown[]) => {
        return fspath.endsWith('/self') ? answer() : statSync(fspath, ...rest)
      }) as never)
    }

    it('should not be walked', async () => {
      statOfSelf(() => {
        return { dev: 1n, ino: 2n }
      })
      const { build } = await walk(mounted)
      expect(build.fspaths).toEqual([`${mounted}/self/a`])
    })

    it('should fail the walk when it cannot be told in a way that is expected', async () => {
      statOfSelf(() => {
        throw Object.assign(new Error('EIO'), { code: 'EIO' })
      })
      await expect(walk(mounted)).rejects.toThrow('EIO')
    })
  })

  describe('a link', () => {
    const linked = makeTempDir('walkDirectory-link', { 'target/x.ts': '', 'gone/z.ts': '', 'y.ts': '' })
    // Links to directories that any user may make on Windows too: the type is ignored elsewhere
    fs.symlinkSync(`${linked}/target`, `${linked}/link.dir`, 'junction')
    fs.symlinkSync(`${linked}/gone`, `${linked}/link.nowhere`, 'junction')
    fs.rmSync(`${linked}/gone`, { recursive: true })
    const canLinkToFile = (() => {
      try {
        fs.symlinkSync(`${linked}/y.ts`, `${linked}/link.md`, 'file')
        return true
      } catch {
        return false
      }
    })()
    afterAll(() => {
      return removeWhenFree(linked)
    })

    /** The names below the directory of the links that a walk of it added. */
    const walked = async () => {
      const { build } = await walk(linked, {}, true)
      return {
        build,
        found: build.fspaths
          .map((fspath) => {
            return fspath.slice(linked.length + 1)
          })
          .sort(),
      }
    }

    it('should not add a link to a directory, nor what is in that directory by the link', async () => {
      const { found } = await walked()
      expect(
        found.filter((name) => {
          return name.startsWith('link.dir')
        })
      ).toEqual([])
      expect(found).toContain('target/x.ts')
    })

    it('should fail the walk when the target of a link fails in a way that is not expected', async () => {
      failFsCall('statSync', `${linked}/link.dir`, 'EIO')
      await expect(walk(linked)).rejects.toThrow('EIO')
      vi.restoreAllMocks()
    })

    it('should add an app execution alias of Windows, though it cannot be followed', async () => {
      const local = makeTempDir('walkDirectory-alias', { 'Microsoft/WindowsApps/tool': '', 'target/x': '' })
      onTestFinished(() => {
        return removeWhenFree(local)
      })
      const aliasPath = `${local}/Microsoft/WindowsApps/winget.exe`
      fs.symlinkSync(`${local}/target`, aliasPath, 'junction')
      failFsCall('statSync', aliasPath, 'EACCES')
      expect((await walk(local)).build.fspaths).toContain(aliasPath)
      vi.restoreAllMocks()
    })

    it('should not add a link to nothing', async () => {
      expect((await walked()).found).not.toContain('link.nowhere')
    })

    it.skipIf(!canLinkToFile)(
      'should add a link to a file, and count its extension (skipped where this user may not make such a link, as on Windows without developer mode)',
      async () => {
        const { build, found } = await walked()
        expect(found).toEqual(['link.md', 'target/x.ts', 'y.ts'])
        expect(build.fileExtensions).toEqual({ '.ts': 2, '.md': 1 })
      }
    )

    it('should count the extension of every path it adds', async () => {
      const { build } = await walked()
      expect(sum(Object.values(build.fileExtensions!))).toBe(build.fspaths.length)
    })
  })

  it('should end without a word for a directory that is not there', async () => {
    const { found, logged } = await walk(`${root}/nosuch`)
    expect(found).toEqual([])
    expect(logged).toEqual([])
  })

  it('should tell once that a directory could not be read when the config says so', async () => {
    const { found, logged } = await walk(`${root}/nosuch`, { printScanErrors: true })
    expect(found).toEqual([])
    expect(logged).toEqual([`Failed to read path: ${root}/nosuch`])
  })
})
