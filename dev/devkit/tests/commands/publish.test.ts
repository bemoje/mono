import { Workspace } from '../../src/repo/workspaces/Workspace'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { createRunContext } from '../helpers/createRunContext'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getPrivateWorkspaceDependencies } from '../../src/lib/publish/getPrivateWorkspaceDependencies'
import { getPublishedVersion } from '../../src/repo/packages/getPublishedVersion'
import { getWorkspaces } from '../../src/repo/workspaces/getWorkspaces'
import { it } from 'vitest'
import { publishAction } from '../../src/commands/publish'
import { runChangesetCli } from '../../src/lib/changeset/runChangesetCli'
import { runProgram } from '@bemoje/run/runProgram'
import { selectWorkspaces } from '../../src/repo/workspaces/selectWorkspaces'
import { vi } from 'vitest'
import { waitUntilNpmPublishUpdatesRegistry } from '../../src/lib/publish/waitUntilNpmPublishUpdatesRegistry'

vi.mock('fs-extra', () => {
  return {
    default: {
      existsSync: vi.fn(),
      readJsonSync: vi.fn(),
      ensureDirSync: vi.fn(),
      lstatSync: vi.fn(),
      mkdtempSync: () => {
        return '/tmp/npm-publish-x'
      },
      writeFileSync: vi.fn(),
      removeSync: vi.fn(),
    },
  }
})
vi.mock('@bemoje/fs/removeWhenFree')
vi.mock('../../src/lib/publish/getPrivateWorkspaceDependencies')
vi.mock('../../src/repo/packages/getPublishedVersion')
vi.mock('../../src/repo/workspaces/getRepoRootDirpath', () => {
  return {
    getRepoRootDirpath: () => {
      return '/repo'
    },
  }
})
vi.mock('../../src/repo/workspaces/getWorkspaces')
vi.mock('../../src/repo/workspaces/selectWorkspaces')
vi.mock('../../src/lib/publish/waitUntilNpmPublishUpdatesRegistry')
vi.mock('@bemoje/run/runProgram')
vi.mock('../../src/lib/changeset/runChangesetCli')

const workspace = (name: string, packageJson: object = {}) => {
  return new Workspace({
    path: `libs/${name}`,
    root: '/repo',
    packageJson: { name: `@fix/${name}`, version: '1.0.0', ...packageJson },
  })
}
const logger = { log: vi.fn(), warn: vi.fn(), error: vi.fn() }

async function publish(selected: Workspace[], pendingBumps: object[] = [], dryRun = false) {
  vi.mocked(getWorkspaces).mockReturnValue(selected)
  vi.mocked(selectWorkspaces).mockReturnValue(selected)
  vi.mocked(fs.existsSync).mockImplementation((path) => {
    return String(path).endsWith('package.json')
  })
  vi.mocked(fs.readJsonSync).mockImplementation((path) => {
    const built = selected.find((ws) => {
      return String(path).includes(`.dist/${ws.path}/`)
    })
    return built ? { name: built.name, version: '1.0.0' } : { releases: pendingBumps }
  })
  vi.mocked(runChangesetCli).mockResolvedValue({ failed: false, all: '' } as never)
  await publishAction(
    createRunContext<Parameters<typeof publishAction>[0]>({
      args: ['all'],
      opts: { concurrency: 10, dryRun },
      logger,
    })
  )
}

const publishedDirectories = () => {
  return vi.mocked(runProgram).mock.calls.map(([, , options]) => {
    return options?.cwd
  })
}
const errorsOf = () => {
  return logger.error.mock.calls.join('\n')
}
const printed = () => {
  return logger.log.mock.calls.join('\n')
}

describe(publishAction.name, () => {
  beforeEach(() => {
    vi.stubEnv('NPM_TOKEN', 'token')
    vi.mocked(getPublishedVersion).mockResolvedValue(undefined)
    vi.mocked(getPrivateWorkspaceDependencies).mockReturnValue([])
    vi.mocked(runProgram).mockResolvedValue({ failed: false } as never)
  })

  afterEach(() => {
    vi.resetAllMocks()
    vi.unstubAllEnvs()
    logger.error.mockClear()
    process.exitCode = undefined
  })

  it('should skip a private workspace and one whose version is on npm', async () => {
    vi.mocked(getPublishedVersion).mockResolvedValue('1.0.0')
    await publish([workspace('a', { private: true }), workspace('b')])
    expect(runProgram).not.toHaveBeenCalled()
    expect(process.exitCode).toBeUndefined()
  })

  it('should refuse a workspace that depends on a private one', async () => {
    vi.mocked(getPrivateWorkspaceDependencies).mockReturnValue(['@fix/private'])
    await publish([workspace('a')])
    expect(runProgram).not.toHaveBeenCalled()
    expect(process.exitCode).toBe(1)
    expect(errorsOf()).toContain('@fix/private')
  })

  it('should refuse while version bumps are pending', async () => {
    await publish([workspace('a')], [{ name: '@fix/a', type: 'patch', oldVersion: '1.0.0', newVersion: '1.0.1' }])
    expect(runProgram).not.toHaveBeenCalled()
    expect(process.exitCode).toBe(1)
    expect(errorsOf()).toContain('version bumps are pending')
  })

  it('should refuse without an npm token', async () => {
    vi.stubEnv('NPM_TOKEN', '')
    await publish([workspace('a')])
    expect(runProgram).not.toHaveBeenCalled()
    expect(process.exitCode).toBe(1)
    expect(errorsOf()).toContain('NPM_TOKEN is not set')
  })

  it('should publish the dependencies of a workspace first', async () => {
    const a = workspace('a')
    const b = workspace('b', { dependencies: { '@fix/a': 'workspace:^' } })
    await publish([b, a])
    expect(publishedDirectories()).toEqual(['/repo/.dist/libs/a', '/repo/.dist/libs/b'])
    expect(process.exitCode).toBeUndefined()
  })

  it('should stop after a failure', async () => {
    vi.mocked(runProgram).mockResolvedValue({ failed: true, exitCode: 1 } as never)
    const a = workspace('a')
    const b = workspace('b', { dependencies: { '@fix/a': 'workspace:^' } })
    await publish([a, b])
    expect(publishedDirectories()).toEqual(['/repo/.dist/libs/a'])
    expect(process.exitCode).toBe(1)
  })

  it('should wait until npm serves a version before it starts what depends on it', async () => {
    const a = workspace('a')
    const b = workspace('b', { dependencies: { '@fix/a': 'workspace:^' } })
    const steps: string[] = []
    vi.mocked(runProgram).mockImplementation((async (
      _program: string,
      _args: string[],
      options: { cwd: string }
    ) => {
      steps.push(`publish ${options.cwd.split('/').pop()}`)
      return { failed: false }
    }) as never)
    vi.mocked(waitUntilNpmPublishUpdatesRegistry).mockImplementation(async (name, version) => {
      steps.push(`wait ${name}@${version}`)
    })
    await publish([b, a])
    expect(steps).toEqual(['publish a', 'wait @fix/a@1.0.0', 'publish b', 'wait @fix/b@1.0.0'])
    expect(printed()).toContain('npm serves @fix/a@1.0.0')
    expect(process.exitCode).toBeUndefined()
  })

  it('should not wait on a dry run', async () => {
    await publish([workspace('a')], [], true)
    expect(runProgram).toHaveBeenCalledTimes(1)
    expect(waitUntilNpmPublishUpdatesRegistry).not.toHaveBeenCalled()
    expect(printed()).toContain('published, dry run (1): @fix/a')
  })

  describe('when npm does not serve a version in time', () => {
    beforeEach(() => {
      vi.mocked(waitUntilNpmPublishUpdatesRegistry).mockRejectedValue(
        new Error('@fix/a@1.0.0 was not served by npm')
      )
    })

    it('should list it apart from the failed, exit with 1 and say that publishing again is safe', async () => {
      await publish([workspace('a')])
      expect(process.exitCode).toBe(1)
      expect(printed()).toContain('published, not served by npm yet (1): @fix/a')
      expect(printed()).not.toContain('failed (')
      expect(printed()).toContain('Running the publish again later is safe')
      expect(errorsOf()).toContain('@fix/a@1.0.0 was not served by npm')
    })

    it('should not start what depends on it', async () => {
      const a = workspace('a')
      const b = workspace('b', { dependencies: { '@fix/a': 'workspace:^' } })
      await publish([a, b])
      expect(publishedDirectories()).toEqual(['/repo/.dist/libs/a'])
      expect(printed()).toContain('not started')
      expect(printed()).toContain('@fix/b')
    })
  })
})
