import type { BuildContext } from '../lib/buildWorkspaces'
import { Workspace } from '@bemoje/monorepo/Workspace'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { buildApp } from '../commands/build_app'
import { createBuildRecord } from '@bemoje/monorepo/createBuildRecord'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getAppBuiltFiles } from '@bemoje/monorepo/getAppBuiltFiles'
import { it } from 'vitest'
import { moveWorkspaceBuild } from '@bemoje/monorepo/moveWorkspaceBuild'
import os from 'node:os'
import { removeWorkspaceBuild } from '@bemoje/monorepo/removeWorkspaceBuild'
import upath from 'upath'
import { vi } from 'vitest'

// Every check passes unless a test says otherwise: tsup writes the bundle and its map, publint finds nothing, and both
// the bundle and the bin file start
const checks = { publint: 0 }
vi.mock('tsup', () => {
  return {
    build: vi.fn(async ({ outDir, entry }: { outDir: string; entry: Record<string, string> }) => {
      for (const name of Object.keys(entry)) {
        fs.outputFileSync(upath.join(outDir, `${name}.cjs`), '')
        fs.outputFileSync(upath.join(outDir, `${name}.cjs.map`), '')
      }
    }),
  }
})
vi.mock('@bemoje/run/runProgram', () => {
  return {
    // npm pack, of the check with publint
    runProgram: vi.fn(async (_program: string, args: string[]) => {
      fs.outputFileSync(upath.join(args[args.indexOf('--pack-destination') + 1], 'packed.tgz'), '')
      return { failed: false, exitCode: 0, stdout: '' }
    }),
  }
})
vi.mock('@bemoje/run/runNpmBin', () => {
  return {
    runNpmBin: vi.fn(async () => {
      return { failed: checks.publint !== 0, exitCode: checks.publint, stdout: '' }
    }),
  }
})
vi.mock('@bemoje/run/runFile', () => {
  return {
    runFile: vi.fn(async () => {
      return { failed: false, exitCode: 0, stdout: 'Usage: app' }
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
vi.mock('@bemoje/monorepo/createAppPublishedPackageJson', () => {
  return {
    createAppPublishedPackageJson: () => {
      return { name: 'app', version: '2.0.0' }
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

describe(buildApp.name, () => {
  let root: string
  let workspace: Workspace
  let context: BuildContext
  const log = { log: vi.fn(), error: vi.fn(), line: vi.fn() }
  const built = () => {
    return upath.join(root, 'apps/app/dist')
  }
  const finished = () => {
    return upath.join(root, '.dist/apps/app')
  }
  // Whether the finished build was in .dist when the build record was saved
  const record = { current: false, savedWithFinishedBuild: undefined as boolean | undefined }

  beforeEach(() => {
    root = upath.normalize(fs.mkdtempSync(upath.join(os.tmpdir(), 'build-app-')))
    workspace = new Workspace({ path: 'apps/app', root, packageJson: { name: 'app', version: '2.0.0' } })
    fs.outputFileSync(workspace.absolute(upath.join(workspace.path, 'README.md')), '# app\n')
    context = { rootDirpath: root, rootPackageJson: {}, workspaces: [workspace], sharedInputs: [], force: false }
    // The build of the version before, which a build of this one replaces
    fs.outputJsonSync(upath.join(finished(), 'package.json'), { name: 'app', version: '1.0.0' })
    checks.publint = 0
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
          record.savedWithFinishedBuild = fs.existsSync(upath.join(finished(), 'app.cjs'))
        },
      }
    })
  })
  afterEach(() => {
    vi.clearAllMocks()
    fs.removeSync(root)
  })

  it('should build in the dist folder of the app, check it there, and then move it to .dist', async () => {
    expect(await buildApp(workspace, context, log)).toEqual({ status: 'built' })
    for (const file of getAppBuiltFiles('app')) {
      expect(fs.existsSync(upath.join(finished(), file)), file).toBe(true)
    }
    expect(fs.readJsonSync(upath.join(finished(), 'package.json')).version).toBe('2.0.0')
    expect(fs.existsSync(built())).toBe(false)
    expect(createBuildRecord).toHaveBeenCalledWith(root, workspace, getAppBuiltFiles('app', []), [])
    expect(record.savedWithFinishedBuild).toBe(true)
  })

  it('should remove the build of the version before from .dist when a check fails, and leave the failed build in the dist folder of the app', async () => {
    checks.publint = 1
    expect(await buildApp(workspace, context, log)).toEqual({ status: 'failed' })
    expect(fs.existsSync(finished())).toBe(false)
    expect(fs.existsSync(upath.join(built(), 'package.json'))).toBe(true)
    expect(record.savedWithFinishedBuild).toBeUndefined()
  })

  it('should fail before it builds anything when the build of the version before cannot be removed from .dist', async () => {
    vi.mocked(removeWorkspaceBuild).mockRejectedValueOnce(new Error('Could not remove the build'))
    expect(await buildApp(workspace, context, log)).toEqual({ status: 'failed' })
    expect(log.error).toHaveBeenCalledWith(expect.stringContaining('Could not remove the build'))
    expect(fs.existsSync(built())).toBe(false)
    expect(record.savedWithFinishedBuild).toBeUndefined()
  })

  it('should fail, and save no build record, when the build cannot be moved to .dist', async () => {
    vi.mocked(moveWorkspaceBuild).mockRejectedValueOnce(new Error('Could not move the build'))
    expect(await buildApp(workspace, context, log)).toEqual({ status: 'failed' })
    expect(log.error).toHaveBeenCalledWith(expect.stringContaining('Could not move the build'))
    expect(record.savedWithFinishedBuild).toBeUndefined()
  })

  it('should leave the build in .dist alone when the build is skipped because it is current', async () => {
    record.current = true
    expect(await buildApp(workspace, context, log)).toEqual({ status: 'skipped', reason: 'dist is current' })
    expect(fs.existsSync(upath.join(finished(), 'package.json'))).toBe(true)
    expect(log.log).toHaveBeenCalledWith(
      expect.stringContaining('.dist/apps/app holds a build of the files as they are now')
    )
  })
})
