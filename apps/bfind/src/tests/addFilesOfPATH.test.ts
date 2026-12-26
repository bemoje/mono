import type { Config } from '../config'
import type { IndexBuild } from '../actions/buildIndex/IndexBuild'
import { PathFilter } from '../actions/buildIndex/PathFilter'
import { addFilesOfPATH } from '../actions/buildIndex/addFilesOfPATH'
import { afterAll } from 'vitest'
import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { failRealpath } from './helpers/failRealpath'
import fs from 'node:fs'
import { it } from 'vitest'
import { makeTempDir } from './helpers/makeTempDir'
import path from 'node:path'
import { testConfig } from './helpers/testConfig'
import { vi } from 'vitest'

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
    fs.rmSync(root, { recursive: true, force: true })
  })

  /** What the builds logged, of the last `add`. */
  let logged: string[] = []

  /** Adds the files of a PATH of the directories to a build that has found `fspaths`. */
  function add(dirnames: string[], settings: Partial<Config> = {}, fspaths: string[] = []): IndexBuild {
    vi.stubEnv(
      'PATH',
      dirnames
        .map((dirname) => {
          return `${root}/${dirname}`
        })
        .join(path.delimiter)
    )
    const config = testConfig(settings)
    logged = []
    const log = (line: string) => {
      logged.push(line)
    }
    const filter = new PathFilter(config, log)
    const build: IndexBuild = { config, filter, log, fspaths: [...fspaths], fileExtensions: {} }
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
    fs.symlinkSync(`${linked}/target`, `${linked}/bin/link.dir`, 'junction')
    fs.symlinkSync(`${linked}/gone`, `${linked}/bin/link.nowhere`, 'junction')
    fs.rmSync(`${linked}/gone`, { recursive: true })
    vi.stubEnv('PATH', `${linked}/bin`)
    const config = testConfig()
    const build: IndexBuild = { config, filter: new PathFilter(config, () => {}), log: () => {}, fspaths: [] }
    addFilesOfPATH(build)
    expect(build.fspaths).toEqual([`${linked}/bin/tool`])
    fs.rmSync(linked, { recursive: true, force: true })
  })

  it('should add the files of the others when a directory cannot be resolved, and tell of it only when the config says so', () => {
    failRealpath(`${root}/bin1`, 'EPERM')
    expect(add(['bin1', 'bin2']).fspaths).toEqual([`${root}/bin2/other.sh`])
    expect(logged).toEqual([])
    add(['bin1', 'bin2'], { printScanErrors: true })
    expect(logged).toEqual([`EPERM: cannot resolve ${root}/bin1`])
  })

  it('should add nothing for a PATH without directories', () => {
    expect(add([]).fspaths).toEqual([])
    expect(add(['nosuch']).fspaths).toEqual([])
  })
})
