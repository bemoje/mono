import { CheckFailedError } from '../lib/CheckFailedError'
import type { DevkitSettings } from '@bemoje/monorepo/DevkitSettings'
import type { LibPlatform } from '@bemoje/monorepo/LibPlatform'
import type { Logger } from '@bemoje/node/Logger'
import type { NodeTie } from '@bemoje/monorepo/NodeTie'
import { Workspace } from '@bemoje/monorepo/Workspace'
import { afterEach } from 'vitest'
import { checkPlatforms } from '../commands/platform_check'
import { createRunContext } from './helpers/createRunContext'
import { defineTags } from '@bemoje/tags/defineTags'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getCopiedNameProblems } from '@bemoje/monorepo/getCopiedNameProblems'
import { getLibNodeTies } from '@bemoje/monorepo/getLibNodeTies'
import { getWorkspaceProblems } from '@bemoje/monorepo/getWorkspaceProblems'
import { getWorkspaces } from '@bemoje/monorepo/getWorkspaces'
import { it } from 'vitest'
import { loadRepoGlobs } from '../lib/repoGlobs'
import { vi } from 'vitest'

vi.mock('@bemoje/monorepo/getRepoRootDirpath', () => {
  return {
    getRepoRootDirpath: () => {
      return '/repo'
    },
  }
})
vi.mock('@bemoje/monorepo/getWorkspaces', () => {
  return { getWorkspaces: vi.fn() }
})
vi.mock('@bemoje/monorepo/getLibNodeTies', () => {
  return { getLibNodeTies: vi.fn() }
})
vi.mock('@bemoje/monorepo/getWorkspaceProblems', () => {
  return {
    getWorkspaceProblems: vi.fn(() => {
      return []
    }),
  }
})
vi.mock('../lib/repoGlobs', () => {
  return {
    loadRepoGlobs: vi.fn(async () => {
      return { problems: [], tags: { tags: defineTags({ a: 'a' }) } }
    }),
  }
})
vi.mock('@bemoje/monorepo/getRepoFileProblems', () => {
  return {
    getRepoFileProblems: vi.fn(() => {
      return []
    }),
  }
})
vi.mock('@bemoje/monorepo/getCopiedNameProblems', () => {
  return {
    getCopiedNameProblems: vi.fn(() => {
      return []
    }),
  }
})

// A platform as it could be on disk, also one that is not a platform: the check is what is tested
const lib = (dirname: string, platform?: string) => {
  return new Workspace({
    path: `libs/${dirname}`,
    root: '/repo',
    packageJson: {
      name: `@fix/${dirname}`,
      ...(platform === undefined ? {} : { devkit: { platform: platform as LibPlatform } }),
    },
  })
}

const chain = (file: string, builtin: string, ...through: string[]): NodeTie => {
  return {
    kind: 'package',
    file,
    package: through[0].split('/')[0],
    builtin,
    chain: [file, ...through, builtin],
  }
}

// Every kind of tie, as the analysis gives them
const TIES: NodeTie[] = [
  { kind: 'builtin', file: 'libs/tied/src/a.ts', builtin: 'util', typeOnly: false },
  { kind: 'builtin', file: 'libs/tied/src/a.ts', builtin: 'util', typeOnly: true },
  { kind: 'builtin', file: 'libs/tied/src/b.ts', builtin: 'util', typeOnly: true },
  { kind: 'builtin', file: 'libs/tied/src/b.ts', builtin: 'fs', typeOnly: false },
  chain('libs/tied/src/a.ts', 'fs', 'fs-extra/lib/index.js', 'graceful-fs/graceful-fs.js'),
  chain('libs/tied/src/a.ts', 'path', 'fs-extra/lib/index.js'),
  chain('libs/tied/src/b.ts', 'fs', 'fs-extra/lib/index.js', 'graceful-fs/graceful-fs.js'),
  chain('libs/tied/src/b.ts', 'path', 'fs-extra/lib/index.js'),
  chain('libs/tied/src/b.ts', 'path', 'upath/dist/index.js'),
  { kind: 'typecheck', file: 'libs/tied/src/c.ts', line: 3, message: "Cannot find name 'process'." },
  { kind: 'typecheck', file: 'libs/tied/src/c.ts', line: 9, message: 'Type is wrong.\n  It is not right.' },
  { kind: 'node-types', referrers: ['@types/fs-extra', 'libs/tied/src/d.ts'] },
  { kind: 'node-types', referrers: [] },
  { kind: 'lib', file: 'libs/tied/src/a.ts', lib: '@fix/fs' },
  { kind: 'lib', file: 'libs/tied/src/b.ts', lib: '@fix/fs' },
]

describe(`${checkPlatforms.name}: what it prints`, () => {
  const lines: string[] = []
  const logger = {
    log: (...args: unknown[]) => {
      return lines.push(args.join(' '))
    },
    warn: (...args: unknown[]) => {
      return lines.push(`WARN ${args.join(' ')}`)
    },
    error: (...args: unknown[]) => {
      return lines.push(`ERROR ${args.join(' ')}`)
    },
  } as unknown as Logger
  afterEach(() => {
    lines.length = 0
  })

  /** What it printed, and whether the check failed. */
  const run = async (workspaces: Workspace[], ties: Record<string, NodeTie[]>) => {
    vi.mocked(getWorkspaces).mockReturnValue(workspaces)
    vi.mocked(getLibNodeTies).mockResolvedValue(new Map(Object.entries(ties)))
    const isFailed = await checkPlatforms(createRunContext({ logger })).then(
      () => {
        return false
      },
      (error) => {
        if (!(error instanceof CheckFailedError)) {
          throw error
        }
        return true
      }
    )
    return { output: lines.join('\n'), isFailed }
  }

  it('should warn for each lib that declares nothing, with its reasons when tied, and list no lib when it passes', async () => {
    const { output, isFailed } = await run(
      [
        lib('fs', 'node'),
        lib('array', 'neutral'),
        lib('free'),
        lib('tied'),
        new Workspace({ path: 'apps/app', root: '/repo', packageJson: { name: '@fix/app' } }),
      ],
      { '@fix/fs': TIES.slice(0, 1), '@fix/array': [], '@fix/free': [], '@fix/tied': TIES }
    )
    expect(output).toBe(
      [
        'WARN @fix/free declares no platform. It is eligible today and can be declared neutral.',
        'WARN @fix/tied declares no platform, and is tied to node (TODO: declare it node, or clean it up):',
        '  built-in fs: libs/tied/src/b.ts',
        '  built-in util: libs/tied/src/a.ts, libs/tied/src/b.ts (type only)',
        '  package fs-extra reaches fs, path, imported by 2 files, e.g.:',
        '    libs/tied/src/a.ts -> fs-extra/lib/index.js -> path',
        '  package upath reaches path, imported by 1 file, e.g.:',
        '    libs/tied/src/b.ts -> upath/dist/index.js -> path',
        "  does not typecheck without node's types:",
        "    libs/tied/src/c.ts:3 Cannot find name 'process'.",
        '    libs/tied/src/c.ts:9 Type is wrong. It is not right.',
        "  node's types are loaded when it is typechecked, referenced by @types/fs-extra, libs/tied/src/d.ts",
        "  node's types are loaded when it is typechecked, by a reference that could not be named",
        '  imports @fix/fs, which is tied to node: libs/tied/src/a.ts, libs/tied/src/b.ts',
      ].join('\n')
    )
    expect(isFailed).toBe(false)
  })

  it('should print nothing when it passes and every lib declares its platform', async () => {
    const { output, isFailed } = await run([lib('array', 'neutral')], { '@fix/array': [] })
    expect(output).toBe('')
    expect(isFailed).toBe(false)
  })

  it('should fail when a lib declared neutral is tied to node, and give its reasons', async () => {
    const { output, isFailed } = await run([lib('array', 'neutral'), lib('map', 'neutral')], {
      '@fix/array': [],
      '@fix/map': TIES.slice(0, 1),
    })
    expect(output).toContain(
      ['Declared neutral (2):', '  ✓ @fix/array', '  ✗ @fix/map', '    built-in util: libs/tied/src/a.ts'].join(
        '\n'
      )
    )
    expect(output).toContain('ERROR 1 lib declared neutral is tied to node: @fix/map.')
    expect(isFailed).toBe(true)
  })

  it('should fail when a declaration is not valid, and leave that lib out of the groups', async () => {
    const { output, isFailed } = await run([lib('array', 'browser'), lib('free')], {
      '@fix/array': [],
      '@fix/free': [],
    })
    expect(output).toContain(
      'ERROR libs/array/package.json (@fix/array): devkit.platform is "browser", which is not a platform. It knows: node, neutral.'
    )
    expect(output).toContain(
      'WARN @fix/free declares no platform. It is eligible today and can be declared neutral.'
    )
    expect(output).not.toContain('  @fix/array')
    expect(output).not.toContain('WARN @fix/array')
    expect(isFailed).toBe(true)
  })

  it('should print what it found and nothing more when the check failed', async () => {
    const { output, isFailed } = await run([lib('map', 'neutral')], { '@fix/map': TIES.slice(0, 1) })
    expect(output).toBe(
      [
        'Declared node (0):',
        '  none',
        '',
        'Declared neutral (1):',
        '  ✗ @fix/map',
        '    built-in util: libs/tied/src/a.ts',
        'ERROR 1 lib declared neutral is tied to node: @fix/map.',
      ].join('\n')
    )
    expect(isFailed).toBe(true)
  })
})

describe(checkPlatforms.name, () => {
  const lines: string[] = []
  const logger = {
    log: (...args: unknown[]) => {
      return lines.push(args.join(' '))
    },
    warn: (...args: unknown[]) => {
      return lines.push(`WARN ${args.join(' ')}`)
    },
    error: (...args: unknown[]) => {
      return lines.push(`ERROR ${args.join(' ')}`)
    },
  } as unknown as Logger
  afterEach(() => {
    process.exitCode = undefined
    lines.length = 0
  })

  const check = (workspaces: Workspace[], ties: Record<string, NodeTie[]>) => {
    vi.mocked(getWorkspaces).mockReturnValue(workspaces)
    vi.mocked(getLibNodeTies).mockResolvedValue(new Map(Object.entries(ties)))
    return checkPlatforms(createRunContext({ logger }))
  }

  it('should throw when a lib declared neutral is tied to node, and leave the exit code alone', async () => {
    const workspaces = [lib('array', 'neutral'), lib('map', 'neutral'), lib('set', 'neutral')]
    const ties = { '@fix/array': [], '@fix/map': TIES.slice(0, 1), '@fix/set': TIES.slice(0, 1) }
    await expect(check(workspaces, ties)).rejects.toThrow(CheckFailedError)
    await expect(check(workspaces, ties)).rejects.toThrow(
      '2 libs declared neutral are tied to node: @fix/map, @fix/set.'
    )
    expect(lines).toContain('ERROR 2 libs declared neutral are tied to node: @fix/map, @fix/set.')
    expect(process.exitCode).toBeUndefined()
  })

  it('should throw when a declaration is not valid, and say how many', async () => {
    const result = check([lib('array', 'browser'), lib('free')], { '@fix/array': [], '@fix/free': [] })
    await expect(result).rejects.toThrow(CheckFailedError)
    await expect(result).rejects.toThrow(
      '1 problem in the config that devkit reads: the commands leave it out, with a warning.'
    )
    expect(
      lines.filter((line) => {
        return line.startsWith('ERROR')
      })
    ).toHaveLength(1)
    expect(process.exitCode).toBeUndefined()
  })

  it('should say both when a declaration is not valid and a lib is tied to node', async () => {
    await expect(
      check([lib('array', 'browser'), lib('map', 'neutral')], { '@fix/array': [], '@fix/map': TIES.slice(0, 1) })
    ).rejects.toMatchObject({
      message:
        '1 problem in the config that devkit reads: the commands leave it out, with a warning.\n1 lib declared neutral is tied to node: @fix/map.',
    })
  })

  it('should fail on every problem of the config that the commands leave out: an unknown key, a wrong value, an external that is no dependency, a pattern that names the root', async () => {
    // A devkit field as it could be on disk, with what this version of devkit does not take
    const withDevkit = (ws: Workspace, devkit: unknown) => {
      return new Workspace({
        path: ws.path,
        root: ws.root,
        packageJson: { name: ws.name, devkit: devkit as DevkitSettings },
      })
    }
    const app = new Workspace({
      path: 'apps/app',
      root: '/repo',
      packageJson: { name: 'app', devkit: { build: { bundleDependencies: true, external: ['not-a-dep'] } } },
    })
    vi.mocked(getWorkspaceProblems).mockReturnValueOnce([
      { file: 'package.json', key: 'workspaces', message: 'package.json: workspaces: "." names the repo root' },
    ])
    const result = check(
      [
        withDevkit(lib('array'), { platform: 'neutral', biuld: {} }),
        withDevkit(lib('map'), { build: { copy: 'a' } }),
        app,
      ],
      { '@fix/array': [], '@fix/map': [] }
    )
    await expect(result).rejects.toThrow('4 problems in the config that devkit reads')
    expect(
      lines.filter((line) => {
        return line.startsWith('ERROR')
      })
    ).toEqual([
      'ERROR package.json: workspaces: "." names the repo root',
      'ERROR libs/array/package.json (@fix/array): devkit.biuld is unknown to this version of devkit, which leaves it out. It knows: build, platform.',
      'ERROR libs/map/package.json (@fix/map): devkit.build.copy has to be a list of strings.',
      'ERROR apps/app/package.json (app): devkit.build.external: "not-a-dep" has to be listed in the dependencies of apps/app/package.json.',
    ])
  })

  it('should fail on each problem of what the tasks read, of the tags, and of a name that a JSON file copies', async () => {
    vi.mocked(loadRepoGlobs).mockResolvedValueOnce({
      problems: [{ file: 'a.test.ts', key: 'line 1', message: 'a.test.ts: line 1: an @reads line names no glob' }],
      tags: { tags: defineTags({ a: { any: ['b'] }, b: { any: ['a'] } }) },
    } as never)
    vi.mocked(getCopiedNameProblems).mockReturnValueOnce([
      { file: 'tsconfig.json', key: 'extends', message: 'tsconfig.json: extends is "x"' },
    ])
    await expect(check([lib('array', 'node')], { '@fix/array': [] })).rejects.toThrow(
      'problems in the config that devkit reads'
    )
    const errors = lines.filter((line) => {
      return line.startsWith('ERROR')
    })
    expect(errors[0]).toBe('ERROR a.test.ts: line 1: an @reads line names no glob')
    expect(
      errors.some((line) => {
        return line.startsWith('ERROR repo.config.ts: tags.a: ')
      })
    ).toBe(true)
    expect(errors).toContain('ERROR tsconfig.json: extends is "x"')
  })

  it('should fail on a tag that says nothing, as on a cycle of tags, naming repo.config.ts and the tag', async () => {
    vi.mocked(loadRepoGlobs).mockResolvedValueOnce({
      problems: [],
      tags: { tags: defineTags({ a: 'a', lonely: { what: 'says nothing' } }) },
    } as never)
    await expect(check([lib('array', 'node')], { '@fix/array': [] })).rejects.toThrow(
      '1 problem in the config that devkit reads'
    )
    const errors = lines.filter((line) => {
      return line.startsWith('ERROR')
    })
    expect(errors).toHaveLength(1)
    expect(errors[0]).toMatch(/^ERROR repo\.config\.ts: tags\.lonely: /)
  })

  it('should only warn for libs that declare no platform, and not throw', async () => {
    await expect(
      check([lib('free'), lib('tied')], { '@fix/free': [], '@fix/tied': TIES })
    ).resolves.toBeUndefined()
    expect(
      lines.filter((line) => {
        return line.startsWith('WARN')
      })
    ).toHaveLength(2)
    expect(
      lines.filter((line) => {
        return line.startsWith('ERROR')
      })
    ).toHaveLength(0)
    expect(process.exitCode).toBeUndefined()
  })
})
