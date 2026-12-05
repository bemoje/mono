import type { Logger } from '@bemoje/node/Logger'
import { Workspace } from '@bemoje/monorepo/Workspace'
import { beforeEach } from 'vitest'
import { confirmPrompt } from '@bemoje/terminal/confirmPrompt'
import { createDependencyGraph } from '@bemoje/monorepo/createDependencyGraph'
import { defineTags } from '@bemoje/tags/defineTags'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { fixMissingDependencies } from './fix_missing_dependencies'
import fs from 'fs-extra'
import { getImportsRecursively } from '@bemoje/monorepo/getImportsRecursively'
import { it } from 'vitest'
import { runProgram } from '@bemoje/run/runProgram'
import { runYarn } from '@bemoje/run/runYarn'
import { vi } from 'vitest'

vi.mock('@bemoje/monorepo/createDependencyGraph', () => {
  return { createDependencyGraph: vi.fn() }
})
vi.mock('@bemoje/monorepo/getImportsRecursively', () => {
  return { getImportsRecursively: vi.fn() }
})
vi.mock('@bemoje/run/runProgram', () => {
  return { runProgram: vi.fn() }
})
vi.mock('@bemoje/run/runYarn', () => {
  return { runYarn: vi.fn() }
})
// The repo of the fixture, /repo, uses yarn
vi.mock('@bemoje/run/findPackageManagerOfFolder', () => {
  return { findPackageManagerOfFolder: vi.fn(() => 'yarn') }
})
vi.mock('@bemoje/terminal/confirmPrompt', () => {
  return { confirmPrompt: vi.fn() }
})
// The playground is a tag of repo.config.ts
vi.mock('@bemoje/monorepo/findRepoConfig', () => {
  return {
    findRepoConfig: vi.fn(async () => {
      return { config: {}, problems: [] }
    }),
  }
})
vi.mock('@bemoje/monorepo/getRepoTags', () => {
  return {
    getRepoTags: vi.fn(() => {
      return { tags: defineTags({ playground: 'apps/playground/**' }) }
    }),
  }
})

// A repo with one lib that imports a lib and a package it does not depend on, and one app that lacks nothing
const packageJsons: Record<string, { name: string; dependencies?: Record<string, string> }> = {
  'libs/a': { name: '@fix/a', dependencies: {} },
  'apps/app': { name: 'app', dependencies: { '@fix/a': 'workspace:^' } },
  'apps/playground': { name: 'playground', dependencies: {} },
}
const workspaces = Object.entries(packageJsons).map(
  ([relativePath, packageJson]) => new Workspace({ path: relativePath, root: '/repo', packageJson })
)

const logger = { info: vi.fn(), log: vi.fn(), error: vi.fn() } as unknown as Logger
// The commands of yarn and of git, in the order they ran
const executed = () => {
  const yarn = vi.mocked(runYarn).mock
  const git = vi.mocked(runProgram).mock
  return [
    ...yarn.calls.map(([args], i) => {
      return { order: yarn.invocationCallOrder[i], words: ['yarn', ...(args ?? [])] }
    }),
    ...git.calls.map(([program, args], i) => {
      return { order: git.invocationCallOrder[i], words: [program, ...(args ?? [])] }
    }),
  ]
    .sort((a, b) => a.order - b.order)
    .map(({ words }) => words.join(' '))
}
const exits = (exitCode: number) =>
  ({
    failed: exitCode !== 0,
    exitCode,
    stdout: '',
    stderr: '',
    isCanceled: false,
    timedOut: false,
    signal: undefined,
  }) as never

describe(fixMissingDependencies.name, () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    vi.clearAllMocks()
    vi.mocked(createDependencyGraph).mockResolvedValue({ root: '/repo', workspaces, modules: new Map() } as never)
    vi.mocked(getImportsRecursively).mockImplementation((async ([entry]: string[]) => {
      return {
        local: entry.includes('libs/a')
          ? { internal: ['@fix/b/sub'], external: { 'ext-one': '^1.0.0' } }
          : { internal: ['@fix/a'], external: {} },
      }
    }) as never)
    vi.mocked(runProgram).mockResolvedValue(exits(0))
    vi.mocked(runYarn).mockResolvedValue(exits(0))
    vi.spyOn(fs, 'existsSync').mockReturnValue(true)
    vi.spyOn(fs, 'readdirSync').mockImplementation(((dir: string) => (dir === 'libs' ? ['a'] : ['app'])) as never)
    vi.spyOn(fs, 'readJsonSync').mockImplementation(
      ((file: string) => packageJsons[file.replace('/package.json', '')]) as never
    )
  })

  it('should add each missing dependency once: a lib of the repo as a workspace: dependency, a package with its version', async () => {
    await fixMissingDependencies(['libs/a', 'apps/app'], { yes: true, isFix: true }, { logger })

    expect(executed()).toEqual([
      'yarn workspace @fix/a add @fix/b@workspace:^',
      'yarn workspace @fix/a add ext-one@^1.0.0',
    ])
  })

  it('should stage the package.json of each workspace it changed, once', async () => {
    await fixMissingDependencies(['libs/a', 'apps/app'], { yes: true, addToStaged: true, isFix: true }, { logger })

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
      await fixMissingDependencies(['libs/a'], { yes: true, isFix: true }, { logger })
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

    await fixMissingDependencies(['apps/app'], { yes: true, isFix: true }, { logger })

    expect(executed()).toEqual(['yarn workspace app add @fix/c -D'])
  })

  it('should check every lib and every app when none is asked for', async () => {
    vi.mocked(getImportsRecursively).mockResolvedValue({ local: { internal: ['@fix/c'], external: {} } } as never)

    await fixMissingDependencies([], { yes: true, isFix: true }, { logger })

    expect(executed()).toEqual([
      'yarn workspace @fix/a add @fix/c@workspace:^',
      'yarn workspace app add @fix/c -D',
    ])
  })

  it('should leave out the workspaces that are not asked for', async () => {
    await fixMissingDependencies(['apps/app'], { yes: true, addToStaged: true, isFix: true }, { logger })

    expect(executed()).toEqual([])
  })

  it('should only check without isFix: run, stage and ask nothing, and fail once naming every command that adds a missing dependency', async () => {
    await expect(
      fixMissingDependencies(['libs/a', 'apps/app'], { isFix: false, addToStaged: true }, { logger })
    ).rejects.toMatchObject({
      message: [
        'Dependencies are missing. These commands add them:',
        'yarn workspace @fix/a add @fix/b@workspace:^',
        'yarn workspace @fix/a add ext-one@^1.0.0',
      ].join('\n'),
    })
    expect(executed()).toEqual([])
    expect(confirmPrompt).not.toHaveBeenCalled()

    await expect(fixMissingDependencies(['apps/app'], { isFix: false }, { logger })).resolves.toBeUndefined()
  })

  it('should log a command that fails, run the ones after it, and then fail with the commands that failed', async () => {
    vi.mocked(runYarn).mockResolvedValueOnce(exits(1))

    await expect(fixMissingDependencies(['libs/a'], { yes: true, isFix: true }, { logger })).rejects.toThrow(
      'Could not fix the missing dependencies. These commands failed: yarn workspace @fix/a add @fix/b@workspace:^'
    )

    expect(logger.error).toHaveBeenCalledWith(
      'yarn workspace @fix/a add @fix/b@workspace:^ failed with exit code 1'
    )
    expect(executed()).toHaveLength(2)
  })

  it('should log a command that cannot be started at all, and fail the same way', async () => {
    vi.mocked(runYarn).mockRejectedValueOnce(new Error('spawn yarn ENOENT'))

    await expect(fixMissingDependencies(['libs/a'], { yes: true, isFix: true }, { logger })).rejects.toThrow(
      'These commands failed: yarn workspace @fix/a add @fix/b@workspace:^'
    )
    expect(logger.error).toHaveBeenCalledWith('spawn yarn ENOENT')
  })

  it('should run each command of the package manager of the repo in the root, each word an argument', async () => {
    await fixMissingDependencies(['libs/a'], { yes: true, isFix: true }, { logger })

    const [args, options] = vi.mocked(runYarn).mock.calls[1]
    expect(args).toEqual(['workspace', '@fix/a', 'add', 'ext-one@^1.0.0'])
    expect(options).toMatchObject({ cwd: '/repo' })
  })

  it("should print the child's lines through the logger: what it writes to stderr as errors", async () => {
    await fixMissingDependencies(['libs/a'], { yes: true, isFix: true }, { logger })
    const { onLine } = vi.mocked(runYarn).mock.calls[0][1]!

    onLine!('➤ YN0000: Done', 'stdout')
    onLine!('oops', 'stderr')

    expect(logger.log).toHaveBeenCalledWith('➤ YN0000: Done')
    expect(logger.error).toHaveBeenCalledWith('oops')
  })

  it('should give each command the stop signal, and run nothing more once it is aborted, and fail', async () => {
    const controller = new AbortController()
    vi.mocked(runYarn).mockImplementationOnce((async () => {
      controller.abort()
      return exits(1)
    }) as never)

    await expect(
      fixMissingDependencies(['libs/a'], { yes: true, signal: controller.signal, isFix: true }, { logger })
    ).rejects.toThrow('Stopped before the missing dependencies were fixed')

    expect(executed()).toHaveLength(1)
    expect(vi.mocked(runYarn).mock.calls[0][1]).toMatchObject({ cancelSignal: controller.signal })
  })
})
