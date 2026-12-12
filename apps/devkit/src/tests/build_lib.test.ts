// The tsup config that every lib of the repo spreads, which says where the built code goes
// @reads tsup.config.base.ts

import type { BuildContext } from '../lib/buildWorkspaces'
import { LibBuiltFile } from '@bemoje/monorepo/LibBuiltFile'
import { Workspace } from '@bemoje/monorepo/Workspace'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { buildLib } from '../commands/build_lib'
import { createBuildRecord } from '@bemoje/monorepo/createBuildRecord'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getLibBuiltFiles } from '@bemoje/monorepo/getLibBuiltFiles'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { it } from 'vitest'
import { moveWorkspaceBuild } from '@bemoje/monorepo/moveWorkspaceBuild'
import os from 'node:os'
import { removeWorkspaceBuild } from '@bemoje/monorepo/removeWorkspaceBuild'
import { runProgram } from '@bemoje/run/runProgram'
import { runRepoProgram } from '@bemoje/monorepo/runRepoProgram'
import upath from 'upath'
import { vi } from 'vitest'

// Every check passes unless a test says otherwise: tsup writes each built file, publint and attw find nothing, and the
// built file loads by import and by require()
const checks = { tsup: 0, package: 0, require: 0 }
vi.mock('@bemoje/monorepo/runRepoProgram', () => {
  return {
    runRepoProgram: vi.fn(async (name: string, args: string[], { cwd }: { cwd: string }) => {
      if (name === 'npm') {
        // npm pack, of the check with publint
        fs.outputFileSync(upath.join(args[args.indexOf('--pack-destination') + 1], 'packed.tgz'), '')
        return { failed: false, exitCode: 0, stdout: '' }
      }
      if (name === 'tsup') {
        for (const file of getLibBuiltFiles().filter((f) => {
          return f.startsWith('lib/')
        })) {
          fs.outputFileSync(upath.join(cwd, 'dist', file), '')
        }
        return { failed: checks.tsup !== 0, exitCode: checks.tsup, stdout: '' }
      }
      // publint and attw
      return { failed: checks.package !== 0, exitCode: checks.package, stdout: '' }
    }),
  }
})
vi.mock('@bemoje/run/runProgram', () => {
  return {
    runProgram: vi.fn(async (_program: string, args: string[]) => {
      return checks.require &&
        args.some((arg) => {
          return arg.includes('require(')
        })
        ? { failed: true, exitCode: 1, stdout: '' }
        : { failed: false, exitCode: 0, stdout: 'OK' }
    }),
  }
})
vi.mock('@bemoje/monorepo/getImportedPackageNames', () => {
  return {
    getImportedPackageNames: async () => {
      return []
    },
  }
})
vi.mock('@bemoje/monorepo/getPublishedVersion', () => {
  return {
    getPublishedVersion: async () => {
      return undefined
    },
  }
})
vi.mock('@bemoje/monorepo/createLibPublishedPackageJson', () => {
  return {
    createLibPublishedPackageJson: () => {
      return { packageJson: { name: '@fix/a', version: '2.0.0' }, unlisted: [] }
    },
  }
})
vi.mock('@bemoje/monorepo/createBuildRecord', () => {
  return { createBuildRecord: vi.fn() }
})
vi.mock('@bemoje/monorepo/removeWorkspaceBuild', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@bemoje/monorepo/removeWorkspaceBuild')>()
  return { removeWorkspaceBuild: vi.fn(actual.removeWorkspaceBuild) }
})
vi.mock('@bemoje/monorepo/moveWorkspaceBuild', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@bemoje/monorepo/moveWorkspaceBuild')>()
  return { moveWorkspaceBuild: vi.fn(actual.moveWorkspaceBuild) }
})

describe('the outDir of the tsup configs', () => {
  // tsup writes the code where the config says, and the build looks for it where LibBuiltFile says. tsup loads its
  // config without the paths of the repo, so the config cannot import that constant: the two are held together here.
  const lib = new Workspace({ path: 'libs/a', root: '/repo', packageJson: { name: '@fix/a' } })
  const workspaceRelativeOutDir = upath.relative(
    lib.path,
    upath.join(lib.buildDir, upath.dirname(LibBuiltFile.code))
  )
  const outDirOf = (config: string) => {
    return /^\s*outDir: '([^']*)',$/m.exec(config)?.[1]
  }

  it('should be the folder of LibBuiltFile in the base that every lib of the repo spreads (tsup.config.base.ts)', () => {
    expect(outDirOf(fs.readFileSync(upath.join(getRepoRootDirpath(), 'tsup.config.base.ts'), 'utf8'))).toBe(
      workspaceRelativeOutDir
    )
  })
})

describe(buildLib.name, () => {
  let root: string
  let workspace: Workspace
  let context: BuildContext
  const log = { log: vi.fn(), error: vi.fn(), line: vi.fn() }
  const built = () => {
    return upath.join(root, 'libs/a/dist')
  }
  const finished = () => {
    return upath.join(root, '.dist/libs/a')
  }
  // Whether the finished build was in .dist when the build record was saved
  const record = { current: false, savedWithFinishedBuild: undefined as boolean | undefined }

  beforeEach(() => {
    root = upath.normalize(fs.mkdtempSync(upath.join(os.tmpdir(), 'build-lib-')))
    workspace = new Workspace({ path: 'libs/a', root, packageJson: { name: '@fix/a', version: '2.0.0' } })
    fs.outputFileSync(workspace.absolute(upath.join(workspace.path, 'README.md')), '# a\n')
    context = { rootDirpath: root, rootPackageJson: {}, workspaces: [workspace], sharedInputs: [], force: false }
    // The build of the version before, which a build of this one replaces
    fs.outputJsonSync(upath.join(finished(), 'package.json'), { name: '@fix/a', version: '1.0.0' })
    Object.assign(checks, { tsup: 0, package: 0, require: 0 })
    Object.assign(record, { current: false, savedWithFinishedBuild: undefined })
    vi.mocked(createBuildRecord).mockImplementation(() => {
      return {
        commitOfInputs: () => {
          return 'commit'
        },
        inputs: () => {
          return []
        },
        isCurrent: () => {
          return record.current
        },
        save: () => {
          record.savedWithFinishedBuild = fs.existsSync(upath.join(finished(), 'lib/index.js'))
        },
      }
    })
  })
  afterEach(() => {
    vi.clearAllMocks()
    fs.removeSync(root)
  })

  it('should build in the dist folder of the lib, check it there, and then move it to .dist', async () => {
    expect(await buildLib(workspace, context, log)).toEqual({ status: 'built' })
    for (const file of getLibBuiltFiles()) {
      expect(fs.existsSync(upath.join(finished(), file)), file).toBe(true)
    }
    expect(fs.readJsonSync(upath.join(finished(), 'package.json')).version).toBe('2.0.0')
    expect(fs.existsSync(built())).toBe(false)
    // The checks ran on the files in the lib's own folder
    for (const [, , options] of [...vi.mocked(runRepoProgram).mock.calls, ...vi.mocked(runProgram).mock.calls]) {
      expect([workspace.absolute(workspace.path), built()]).toContain(options?.cwd)
    }
    expect(createBuildRecord).toHaveBeenCalledWith(root, workspace, getLibBuiltFiles(), [])
  })

  it('should check the types with attw as those of a package that is ESM only', async () => {
    await buildLib(workspace, context, log)
    const attw = vi.mocked(runRepoProgram).mock.calls.find(([name]) => {
      return name === 'attw'
    })
    expect(attw?.[1]).toEqual(expect.arrayContaining(['--profile', 'esm-only']))
  })

  it('should load the built ESM file by import, and by require() from CommonJS without the CommonJS hooks of tsx', async () => {
    await buildLib(workspace, context, log)
    const loads = vi
      .mocked(runProgram)
      .mock.calls.filter(([program]) => {
        return program === process.execPath
      })
      .map(([, args]) => {
        return args
      })
    expect(loads).toEqual([
      ['--import', 'tsx', '--import', './dist/lib/index.js', '-e', "console.log('OK')"],
      [
        '--import',
        'tsx/esm',
        '--input-type=commonjs',
        '-e',
        "console.log(require('./dist/lib/index.js')[Symbol.toStringTag] === 'Module' ? 'OK' : 'not loaded as ESM')",
      ],
    ])
  })

  it('should fail, and leave the build in the dist folder of the lib, when the built file does not load by require()', async () => {
    checks.require = 1
    expect(await buildLib(workspace, context, log)).toEqual({ status: 'failed' })
    expect(log.error).toHaveBeenCalledWith(expect.stringContaining('by require()'))
    expect(fs.existsSync(finished())).toBe(false)
    expect(fs.existsSync(upath.join(built(), 'lib/index.js'))).toBe(true)
  })

  it("should leave node's own modules out of the build by their node: name too", async () => {
    // tsup's declaration build knows `util` as a module of node but not `node:util`: it looks for that one among the
    // installed packages, and fails on a type that a lib imports from it
    await buildLib(workspace, context, log)
    const tsupArgs = vi.mocked(runRepoProgram).mock.calls.find(([name]) => {
      return name === 'tsup'
    })![1]
    for (const name of ['node:util', 'node:fs', 'node:fs/promises', 'node:test']) {
      expect(tsupArgs, name).toContain(`--external=${name}`)
    }
    expect(tsupArgs).not.toContain('--external=node:node:test')
  })

  it('should save the build record when the build is in .dist', async () => {
    await buildLib(workspace, context, log)
    expect(record.savedWithFinishedBuild).toBe(true)
  })

  it('should remove the build of the version before from .dist when a check fails, and leave the failed build in the dist folder of the lib', async () => {
    checks.package = 1
    expect(await buildLib(workspace, context, log)).toEqual({ status: 'failed' })
    expect(fs.existsSync(finished())).toBe(false)
    expect(fs.existsSync(upath.join(built(), 'package.json'))).toBe(true)
    expect(record.savedWithFinishedBuild).toBeUndefined()
  })

  it('should remove the build of the version before from .dist also when tsup fails', async () => {
    checks.tsup = 1
    expect(await buildLib(workspace, context, log)).toEqual({ status: 'failed' })
    expect(fs.existsSync(finished())).toBe(false)
  })

  it('should fail before it builds anything when the build of the version before cannot be removed from .dist', async () => {
    vi.mocked(removeWorkspaceBuild).mockRejectedValueOnce(new Error('Could not remove the build'))
    expect(await buildLib(workspace, context, log)).toEqual({ status: 'failed' })
    expect(log.error).toHaveBeenCalledWith(expect.stringContaining('Could not remove the build'))
    expect(fs.existsSync(built())).toBe(false)
    expect(record.savedWithFinishedBuild).toBeUndefined()
  })

  it('should fail, and save no build record, when the build cannot be moved to .dist', async () => {
    vi.mocked(moveWorkspaceBuild).mockRejectedValueOnce(new Error('Could not move the build'))
    expect(await buildLib(workspace, context, log)).toEqual({ status: 'failed' })
    expect(log.error).toHaveBeenCalledWith(expect.stringContaining('Could not move the build'))
    expect(record.savedWithFinishedBuild).toBeUndefined()
  })

  it('should leave the build in .dist alone when the build is skipped because it is current', async () => {
    record.current = true
    expect(await buildLib(workspace, context, log)).toEqual({ status: 'skipped', reason: 'dist is current' })
    expect(fs.existsSync(upath.join(finished(), 'package.json'))).toBe(true)
    expect(log.log).toHaveBeenCalledWith(
      expect.stringContaining('.dist/libs/a holds a build of the files as they are now')
    )
  })
})
