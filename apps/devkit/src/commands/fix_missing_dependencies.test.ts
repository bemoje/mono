import type { Logger } from '@bemoje/node/createLogger'
import { beforeEach } from 'vitest'
import { createDependencyGraph } from '@bemoje/monorepo/createDependencyGraph'
import { defineTags } from '@bemoje/tags/defineTags'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { fixMissingDependencies } from './fix_missing_dependencies'
import fs from 'fs-extra'
import { getImportsRecursively } from '@bemoje/monorepo/getImportsRecursively'
import { it } from 'vitest'
import { runChild } from '@bemoje/monorepo/runChild'
import { vi } from 'vitest'

vi.mock('@bemoje/monorepo/createDependencyGraph', () => ({ createDependencyGraph: vi.fn() }))
vi.mock('@bemoje/monorepo/getImportsRecursively', () => ({ getImportsRecursively: vi.fn() }))
vi.mock('@bemoje/monorepo/runChild', () => ({ runChild: vi.fn() }))
// The playground is a tag of repo.config.ts
vi.mock('@bemoje/monorepo/findRepoConfig', () => ({
  findRepoConfig: vi.fn(async () => ({ config: {}, problems: [] })),
}))
vi.mock('@bemoje/monorepo/getRepoTags', () => ({
  getRepoTags: vi.fn(() => ({ tags: defineTags({ playground: 'apps/playground/**' }) })),
}))

// A repo with one lib that imports a lib and a package it does not depend on, and one app that lacks nothing
const packageJsons: Record<string, { name: string; dependencies?: Record<string, string> }> = {
  'libs/a': { name: '@fix/a', dependencies: {} },
  'apps/app': { name: 'app', dependencies: { '@fix/a': 'workspace:^' } },
  'apps/playground': { name: 'playground', dependencies: {} },
}
const workspaces = Object.entries(packageJsons).map(([relativePath, packageJson]) => ({
  name: packageJson.name,
  path: `/repo/${relativePath}`,
  relativePath,
  origin: relativePath.split('/')[0],
  packageJson,
}))

const logger = { info: vi.fn(), log: vi.fn(), error: vi.fn() } as unknown as Logger
const executed = () => vi.mocked(runChild).mock.calls.map(([command, args]) => [command, ...args].join(' '))
const exits = (exitCode: number) => ({ exitCode, stdout: '', stderr: '', output: '' })

describe(fixMissingDependencies.name, () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    vi.clearAllMocks()
    vi.mocked(createDependencyGraph).mockResolvedValue({ root: '/repo', workspaces, modules: new Map() } as never)
    vi.mocked(getImportsRecursively).mockImplementation((async ([entry]: string[]) => ({
      local: entry.includes('libs/a')
        ? { internal: ['@fix/b/sub'], external: { 'ext-one': '^1.0.0' } }
        : { internal: ['@fix/a'], external: {} },
    })) as never)
    vi.mocked(runChild).mockResolvedValue(exits(0))
    vi.spyOn(fs, 'existsSync').mockReturnValue(true)
    vi.spyOn(fs, 'readdirSync').mockImplementation(((dir: string) => (dir === 'libs' ? ['a'] : ['app'])) as never)
    vi.spyOn(fs, 'readJsonSync').mockImplementation(
      ((file: string) => packageJsons[file.replace('/package.json', '')]) as never
    )
  })

  it('should add each missing dependency once: a lib of the repo as a workspace: dependency, a package with its version', async () => {
    await fixMissingDependencies(['libs/a', 'apps/app'], { yes: true }, { logger })

    expect(executed()).toEqual([
      'yarn workspace @fix/a add @fix/b@workspace:^',
      'yarn workspace @fix/a add ext-one@^1.0.0',
    ])
  })

  it('should stage the package.json of each workspace it changed, once', async () => {
    await fixMissingDependencies(['libs/a', 'apps/app'], { yes: true, addToStaged: true }, { logger })

    expect(executed()).toEqual([
      'yarn workspace @fix/a add @fix/b@workspace:^',
      'yarn workspace @fix/a add ext-one@^1.0.0',
      'git add libs/a/package.json',
    ])
  })

  it('should move a lib of the repo that a lib lists as a devDependency to its dependencies', async () => {
    const lib = packageJsons['libs/a'] as { devDependencies?: Record<string, string> }
    lib.devDependencies = { '@fix/b': 'workspace:^' }
    try {
      await fixMissingDependencies(['libs/a'], { yes: true }, { logger })
    } finally {
      delete lib.devDependencies
    }

    expect(executed()).toEqual([
      'yarn workspace @fix/a remove @fix/b',
      'yarn workspace @fix/a add @fix/b@workspace:^',
      'yarn workspace @fix/a add ext-one@^1.0.0',
    ])
  })

  it('should add a lib of the repo that an app imports as a devDependency: the app bundles it', async () => {
    vi.mocked(getImportsRecursively).mockResolvedValue({ local: { internal: ['@fix/c'], external: {} } } as never)

    await fixMissingDependencies(['apps/app'], { yes: true }, { logger })

    expect(executed()).toEqual(['yarn workspace app add @fix/c -D'])
  })

  it('should check every lib and every app when none is asked for', async () => {
    vi.mocked(getImportsRecursively).mockResolvedValue({ local: { internal: ['@fix/c'], external: {} } } as never)

    await fixMissingDependencies([], { yes: true }, { logger })

    expect(executed()).toEqual([
      'yarn workspace @fix/a add @fix/c@workspace:^',
      'yarn workspace app add @fix/c -D',
    ])
  })

  it('should leave out the workspaces that are not asked for', async () => {
    await fixMissingDependencies(['apps/app'], { yes: true, addToStaged: true }, { logger })

    expect(executed()).toEqual([])
  })

  it('should log a command that fails, run the ones after it, and then fail with the commands that failed', async () => {
    vi.mocked(runChild).mockResolvedValueOnce(exits(1))

    await expect(fixMissingDependencies(['libs/a'], { yes: true }, { logger })).rejects.toThrow(
      'Could not fix the missing dependencies. These commands failed: yarn workspace @fix/a add @fix/b@workspace:^'
    )

    expect(logger.error).toHaveBeenCalledWith(
      'yarn workspace @fix/a add @fix/b@workspace:^ failed with exit code 1'
    )
    expect(executed()).toHaveLength(2)
  })

  it('should log a command that cannot be started at all, and fail the same way', async () => {
    vi.mocked(runChild).mockRejectedValueOnce(new Error('spawn yarn ENOENT'))

    await expect(fixMissingDependencies(['libs/a'], { yes: true }, { logger })).rejects.toThrow(
      'These commands failed: yarn workspace @fix/a add @fix/b@workspace:^'
    )
    expect(logger.error).toHaveBeenCalledWith('spawn yarn ENOENT')
  })

  it('should run each command as a child, each word an argument, without waiting in this process', async () => {
    await fixMissingDependencies(['libs/a'], { yes: true }, { logger })

    expect(vi.mocked(runChild).mock.calls[1].slice(0, 2)).toEqual([
      'yarn',
      ['workspace', '@fix/a', 'add', 'ext-one@^1.0.0'],
    ])
  })

  it("should print the child's lines through the logger: what it writes to stderr as errors", async () => {
    await fixMissingDependencies(['libs/a'], { yes: true }, { logger })
    const { onLine } = vi.mocked(runChild).mock.calls[0][2]!

    onLine!('➤ YN0000: Done', 'stdout')
    onLine!('oops', 'stderr')

    expect(logger.log).toHaveBeenCalledWith('➤ YN0000: Done')
    expect(logger.error).toHaveBeenCalledWith('oops')
  })

  it('should give each command the stop signal, and run nothing more once it is aborted, and fail', async () => {
    const controller = new AbortController()
    vi.mocked(runChild).mockImplementationOnce(async () => {
      controller.abort()
      return exits(1)
    })

    await expect(
      fixMissingDependencies(['libs/a'], { yes: true, signal: controller.signal }, { logger })
    ).rejects.toThrow('Stopped before the missing dependencies were fixed')

    expect(executed()).toHaveLength(1)
    expect(vi.mocked(runChild).mock.calls[0][2]).toMatchObject({ signal: controller.signal })
  })
})
