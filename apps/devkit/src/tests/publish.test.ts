import { Workspace } from '@bemoje/monorepo/Workspace'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { createRunContext } from './helpers/createRunContext'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getPrivateWorkspaceDependencies } from '@bemoje/monorepo/getPrivateWorkspaceDependencies'
import { getPublishedVersion } from '@bemoje/monorepo/getPublishedVersion'
import { getWorkspaces } from '@bemoje/monorepo/getWorkspaces'
import { it } from 'vitest'
import { publishAction } from '../commands/publish'
import { runChangesetCli } from '../lib/runChangesetCli'
import { runProgram } from '@bemoje/run/runProgram'
import { selectWorkspaces } from '@bemoje/monorepo/selectWorkspaces'
import { vi } from 'vitest'

vi.mock('fs-extra', () => {
  return {
    default: {
      existsSync: vi.fn(),
      readJsonSync: vi.fn(),
      ensureDirSync: vi.fn(),
      mkdtempSync: () => {
        return '/tmp/npm-publish-x'
      },
      writeFileSync: vi.fn(),
      removeSync: vi.fn(),
    },
  }
})
vi.mock('@bemoje/monorepo/getPrivateWorkspaceDependencies')
vi.mock('@bemoje/monorepo/getPublishedVersion')
vi.mock('@bemoje/monorepo/getRepoRootDirpath', () => {
  return {
    getRepoRootDirpath: () => {
      return '/repo'
    },
  }
})
vi.mock('@bemoje/monorepo/getWorkspaces')
vi.mock('@bemoje/monorepo/selectWorkspaces')
vi.mock('@bemoje/run/runProgram')
vi.mock('../lib/runChangesetCli')

const workspace = (name: string, packageJson: object = {}) => {
  return new Workspace({
    path: `libs/${name}`,
    root: '/repo',
    packageJson: { name: `@fix/${name}`, version: '1.0.0', ...packageJson },
  })
}
const logger = { log: vi.fn(), warn: vi.fn(), error: vi.fn() }

async function publish(selected: Workspace[], pendingBumps: object[] = []) {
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
      opts: { concurrency: '10', dryRun: false },
      logger,
    })
  )
}

const publishedFolders = () => {
  return vi.mocked(runProgram).mock.calls.map(([, , options]) => {
    return options?.cwd
  })
}
const errorsOf = () => {
  return logger.error.mock.calls.join('\n')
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
    expect(publishedFolders()).toEqual(['/repo/.dist/libs/a', '/repo/.dist/libs/b'])
    expect(process.exitCode).toBeUndefined()
  })

  it('should stop after a failure', async () => {
    vi.mocked(runProgram).mockResolvedValue({ failed: true, exitCode: 1 } as never)
    const a = workspace('a')
    const b = workspace('b', { dependencies: { '@fix/a': 'workspace:^' } })
    await publish([a, b])
    expect(publishedFolders()).toEqual(['/repo/.dist/libs/a'])
    expect(process.exitCode).toBe(1)
  })
})
