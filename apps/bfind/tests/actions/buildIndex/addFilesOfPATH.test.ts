import { onTestFinished } from 'vitest'
import type { IndexBuild } from '../../../src/actions/buildIndex/IndexBuild'
import { PathFilter } from '../../../src/actions/buildIndex/PathFilter'
import { addFilesOfPATH } from '../../../src/actions/buildIndex/addFilesOfPATH'
import { afterAll } from 'vitest'
import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { failFsCall } from '../../helpers/failFsCall'
import { failRealpath } from '../../helpers/failRealpath'
import fs from 'node:fs'
import { it } from 'vitest'
import { makeTempDir } from '../../helpers/makeTempDir'
import path from 'node:path'
import { testSettings } from '../../helpers/testSettings'
import { vi } from 'vitest'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'

describe(addFilesOfPATH.name, () => {
  const root = makeTempDir('addFilesOfPATH', {
    'bin1/tool.exe': '',
    'bin1/run': '',
    'bin1/nested/hidden.exe': '',
    'bin2/other.sh': '',
    'elsewhere/not-on-path.sh': '',
  })
  afterEach(() => {
    vi.restoreAllMocks()
  })
  afterAll(() => {
    vi.unstubAllEnvs()
    return removeWhenFree(root)
  })

  /** What the builds logged, of the last `add`. */
  let logged: string[] = []

  /** Adds the files of a PATH of the directories to a build that has found `fspaths`. */
  function add(
    dirnames: string[],
    settings: Partial<IndexBuild['settings']> = {},
    fspaths: string[] = []
  ): IndexBuild {
    vi.stubEnv(
      'PATH',
      dirnames
        .map((dirname) => {
          return `${root}/${dirname}`
        })
        .join(path.delimiter)
    )
    const ofBuild = testSettings(settings)
    logged = []
    const log = (line: string) => {
      logged.push(line)
    }
    const filter = new PathFilter(ofBuild, log)
    const build: IndexBuild = { settings: ofBuild, filter, log, fspaths: [...fspaths], fileExtensions: {} }
    addFilesOfPATH(build)
    return build
  }

  it('should add the files directly in each directory of the PATH, and none below or beside them', () => {
    expect(add(['bin1', 'bin2']).fspaths.sort()).toEqual([
      `${root}/bin1/run`,
      `${root}/bin1/tool.exe`,
      `${root}/bin2/other.sh`,
    ])
  })

  it('should add after what the build has found, and not a file it has found already', () => {
    const found = [`${root}/elsewhere/not-on-path.sh`, `${root}/bin2/other.sh`]
    expect(add(['bin2', 'bin2'], {}, found).fspaths).toEqual(found)
  })

  it('should not add a file that is ignored, nor the files of a directory that is', () => {
    const settings = { ignoreFileExtensionsGlob: ['exe'], ignoreDirnamesGlob: ['bin2'] }
    expect(add(['bin1', 'bin2'], settings).fspaths).toEqual([`${root}/bin1/run`])
  })

  it('should count the extension of every file it adds', () => {
    const found = [`${root}/bin1/run`]
    expect(add(['bin1', 'bin2'], {}, found).fileExtensions).toEqual({ '.exe': 1, '.sh': 1 })
  })

  it('should not add a link to a directory, nor one to nothing', () => {
    const linked = makeTempDir('addFilesOfPATH-link', { 'bin/tool': '', 'target/x': '', 'gone/y': '' })
    onTestFinished(() => {
      return removeWhenFree(linked)
    })
    fs.symlinkSync(`${linked}/target`, `${linked}/bin/link.dir`, 'junction')
    fs.symlinkSync(`${linked}/gone`, `${linked}/bin/link.nowhere`, 'junction')
    fs.rmSync(`${linked}/gone`, { recursive: true })
    vi.stubEnv('PATH', `${linked}/bin`)
    const settings = testSettings()
    const build: IndexBuild = { settings, filter: new PathFilter(settings, () => {}), log: () => {}, fspaths: [] }
    addFilesOfPATH(build)
    expect(build.fspaths).toEqual([`${linked}/bin/tool`])
  })

  it('should add the files of the others when a directory cannot be resolved, and tell of it only when the config says so', () => {
    failRealpath(`${root}/bin1`, 'EPERM')
    expect(add(['bin1', 'bin2']).fspaths).toEqual([`${root}/bin2/other.sh`])
    expect(logged).toEqual([])
    add(['bin1', 'bin2'], { printScanErrors: true })
    expect(logged).toEqual([`EPERM: cannot resolve ${root}/bin1`])
  })

  it.each(['ENOENT', 'ENOTDIR', 'EACCES', 'EPERM', 'UNKNOWN', 'EIO'])(
    'should add the files of the others when a directory cannot be read (%s), and say why',
    (code) => {
      failFsCall('readdirSync', `${root}/bin1`, code)
      expect(add(['bin1', 'bin2'], { printScanErrors: true }).fspaths).toEqual([`${root}/bin2/other.sh`])
      expect(logged).toEqual([`${code}: cannot read ${root}/bin1`])
    }
  )

  it('should let an error through that is none of the file system', () => {
    vi.spyOn(fs, 'readdirSync').mockImplementation(() => {
      throw new TypeError('a bug')
    })
    expect(() => {
      return add(['bin1'])
    }).toThrow('a bug')
  })

  describe('a link', () => {
    const linked = makeTempDir('addFilesOfPATH-stat', { 'bin/tool': '', 'target/x': '' })
    fs.symlinkSync(`${linked}/target`, `${linked}/bin/link`, 'junction')
    afterAll(() => {
      return removeWhenFree(linked)
    })

    /** Adds the files of the PATH that has the link to a build of its own. */
    function addLinked(): string[] {
      vi.stubEnv('PATH', `${linked}/bin`)
      const settings = testSettings()
      const build: IndexBuild = {
        settings,
        filter: new PathFilter(settings, () => {}),
        log: () => {},
        fspaths: [],
      }
      addFilesOfPATH(build)
      return build.fspaths
    }

    it.each(['ENOENT', 'ELOOP', 'EACCES', 'EPERM', 'EBUSY', 'UNKNOWN', 'EIO'])(
      'should not add one whose target cannot be read (%s)',
      (code) => {
        failFsCall('statSync', `${linked}/bin/link`, code)
        expect(addLinked()).toEqual([`${linked}/bin/tool`])
      }
    )

    it('should let an error through that is none of the file system', () => {
      vi.spyOn(fs, 'statSync').mockImplementation(() => {
        throw new TypeError('a bug')
      })
      expect(addLinked).toThrow('a bug')
    })
  })

  describe('an app execution alias of Windows', () => {
    const local = makeTempDir('addFilesOfPATH-alias', { 'Microsoft/WindowsApps/tool': '', 'target/x': '' })
    const aliasPath = `${local}/Microsoft/WindowsApps/winget.exe`
    // A test cannot make an alias: a junction is a link too, and following it is made to fail as following one does
    fs.symlinkSync(`${local}/target`, aliasPath, 'junction')
    afterAll(() => {
      return removeWhenFree(local)
    })

    /** Adds the files of the PATH that has the alias to a build of its own. */
    function addAliased(): string[] {
      vi.stubEnv('PATH', `${local}/Microsoft/WindowsApps`)
      const settings = testSettings()
      const build: IndexBuild = {
        settings,
        filter: new PathFilter(settings, () => {}),
        log: () => {},
        fspaths: [],
      }
      addFilesOfPATH(build)
      return build.fspaths.sort()
    }

    it('should add it, though it cannot be followed', () => {
      failFsCall('statSync', aliasPath, 'EACCES')
      expect(addAliased()).toEqual([`${local}/Microsoft/WindowsApps/tool`, aliasPath])
    })

    it.each(['ENOENT', 'EPERM', 'UNKNOWN', 'EIO'])(
      'should not add a link beside the aliases whose target cannot be read (%s)',
      (code) => {
        failFsCall('statSync', aliasPath, code)
        expect(addAliased()).toEqual([`${local}/Microsoft/WindowsApps/tool`])
      }
    )
  })

  it('should add nothing for a PATH without directories', () => {
    expect(add([]).fspaths).toEqual([])
    expect(add(['nosuch']).fspaths).toEqual([])
  })
})
