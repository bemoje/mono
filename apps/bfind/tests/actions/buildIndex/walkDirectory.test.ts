import { onTestFinished } from 'vitest'
import type { IndexBuild } from '../../../src/actions/buildIndex/IndexBuild'
import { PathFilter } from '../../../src/actions/buildIndex/PathFilter'
import { afterAll } from 'vitest'
import { beforeAll } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { failFsCall } from '../../helpers/failFsCall'
import fs from 'node:fs'
import { it } from 'vitest'
import { makeTempDir } from '../../helpers/makeTempDir'
import { range } from 'es-toolkit/math/range'
import { sum } from 'es-toolkit/math/sum'
import { testSettings } from '../../helpers/testSettings'
import upath from 'upath'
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
    const { found } = await walk(root, { ignore: ['.git/', 'node_modules/', 'deep/'] })
    expect(found).toEqual(['Makefile', 'a.ts', 'src/b.TS'])
  })

  it('should not add a file that is ignored', async () => {
    const { found } = await walk(root, {
      ignore: ['*.log', 'Makefile', '*.js'],
    })
    expect(found).toEqual(['.git/config', 'a.ts', 'src/b.TS', 'src/deep/c.json'])
  })

  it('should not go into a directory that is walked by itself', async () => {
    const { build } = await walk(`${root}/empty`)
    await walkDirectory(build, root, new Set([root, `${root}/src`, `${root}/.git`]))
    expect(build.fspaths.sort()).toEqual([`${root}/Makefile`, `${root}/a.ts`, `${root}/node_modules/pkg/index.js`])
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
    onTestFinished(() => {
      return removeWhenFree(twice)
    })
    fs.mkdirSync(`${twice}/b`)
    fs.linkSync(`${twice}/a/f.txt`, `${twice}/b/f.txt`)
    const { build } = await walk(twice)
    expect(build.fspaths.sort()).toEqual([`${twice}/a/f.txt`, `${twice}/b/f.txt`])
  })

  it('should add every file of many that have one name', async () => {
    const many = makeTempDir(
      'walkDirectory-one-name',
      Object.fromEntries(
        range(600).map((n) => {
          return [`d${n}/index.js`, '']
        })
      )
    )
    onTestFinished(() => {
      return removeWhenFree(many)
    })
    const { build } = await walk(many)
    expect(new Set(build.fspaths).size).toBe(600)
  })

  it('should add a file that has the name of an ignored directory', async () => {
    const named = makeTempDir('walkDirectory-named', { 'src/dist': '', 'dist/x': '' })
    onTestFinished(() => {
      return removeWhenFree(named)
    })
    expect((await walk(named, { ignore: ['dist/'] })).build.fspaths).toEqual([`${named}/src/dist`])
  })

  it('should not go into a directory that it is in already, as a volume mounted inside itself', async () => {
    const mounted = makeTempDir('walkDirectory-mount', { 'a': '', 'lib/mount/b': '' })
    onTestFinished(() => {
      return removeWhenFree(mounted)
    })
    const { ino } = fs.lstatSync(mounted)
    const identity = fs.statSync(mounted, { bigint: true })
    const isMount = (fspath: unknown) => {
      return upath.toUnix(String(fspath)) === `${mounted}/lib/mount`
    }
    const [lstat, statSync] = [fs.lstat, fs.statSync] as ((...args: unknown[]) => unknown)[]
    vi.spyOn(fs, 'lstat').mockImplementation(((fspath: string, done: (error: unknown, stats: object) => void) => {
      lstat(fspath, (error: unknown, stats: object) => {
        done(error, isMount(fspath) ? Object.assign(stats, { ino }) : stats)
      })
    }) as never)
    vi.spyOn(fs, 'statSync').mockImplementation(((...args: unknown[]) => {
      return isMount(args[0]) ? identity : statSync(...args)
    }) as never)
    const { build } = await walk(mounted)
    vi.restoreAllMocks()
    expect(build.fspaths).toEqual([`${mounted}/a`])
  })

  describe('a link', () => {
    const linked = makeTempDir('walkDirectory-link', { 'target/x.ts': '', 'gone/z.ts': '', 'y.ts': '' })
    // Links to directories that any user may make on Windows too: the type is ignored elsewhere
    fs.symlinkSync(`${linked}/target`, `${linked}/link.dir`, 'junction')
    fs.symlinkSync(`${linked}/gone`, `${linked}/link.nowhere`, 'junction')
    const canLinkToFile = (() => {
      try {
        fs.symlinkSync(`${linked}/y.ts`, `${linked}/link.md`, 'file')
        return true
      } catch {
        return false
      }
    })()
    beforeAll(() => {
      return removeWhenFree(`${linked}/gone`)
    })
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

    it('should leave out a link whose target the file system fails, and go on', async () => {
      failFsCall('statSync', `${linked}/link.dir`, 'EIO')
      expect((await walk(linked)).build.fspaths).toContain(`${linked}/y.ts`)
      vi.restoreAllMocks()
    })

    it('should fail the walk for what is no failure of the file system', async () => {
      vi.spyOn(fs, 'statSync').mockImplementation(() => {
        throw new TypeError('a bug')
      })
      await expect(walk(linked)).rejects.toThrow('a bug')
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
