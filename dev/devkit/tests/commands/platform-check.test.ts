import { CheckFailedError } from '../../src/lib/CheckFailedError'
import type { DevkitSettings } from '../../src/repo/workspaces/DevkitSettings'
import type { LibPlatform } from '../../src/repo/workspaces/LibPlatform'
import type { Logger } from '@bemoje/node/Logger'
import type { NodeTie } from '../../src/lib/platform/NodeTie'
import { Workspace } from '../../src/repo/workspaces/Workspace'
import { afterEach } from 'vitest'
import { platformCheckAction } from '../../src/commands/platform-check'
import { createRunContext } from '../helpers/createRunContext'
import { defineTags } from '@bemoje/tags/defineTags'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getCopiedNameProblems } from '../../src/repo/config/getCopiedNameProblems'
import { getLibNodeTies } from '../../src/lib/platform/getLibNodeTies'
import { getWorkspaceProblems } from '../../src/repo/workspaces/getWorkspaceProblems'
import { getWorkspaces } from '../../src/repo/workspaces/getWorkspaces'
import { it } from 'vitest'
import { loadRepoGlobs } from '../../src/repo/config/loadRepoGlobs'
import { vi } from 'vitest'

vi.mock('../../src/repo/workspaces/getRepoRootDirpath', () => {
  return {
    getRepoRootDirpath: () => {
      return '/repo'
    },
  }
})
vi.mock('../../src/repo/workspaces/getWorkspaces', () => {
  return { getWorkspaces: vi.fn() }
})
vi.mock('../../src/lib/platform/getLibNodeTies', () => {
  return { getLibNodeTies: vi.fn() }
})
vi.mock('../../src/repo/workspaces/getWorkspaceProblems', () => {
  return {
    getWorkspaceProblems: vi.fn(() => {
      return []
    }),
  }
})
vi.mock('../../src/repo/config/loadRepoGlobs', () => {
  return {
    loadRepoGlobs: vi.fn(async () => {
      return { problems: [], tags: { tags: defineTags({ a: 'a' }) } }
    }),
  }
})
vi.mock('../../src/repo/config/getRepoFileProblems', () => {
  return {
    getRepoFileProblems: vi.fn(() => {
      return []
    }),
  }
})
vi.mock('../../src/repo/config/getCopiedNameProblems', () => {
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

describe(platformCheckAction.name, () => {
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
    return platformCheckAction(createRunContext({ logger }))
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

  it('should fail on each workspace of dev/ that is not private, naming its package.json', async () => {
    const dev = (dirname: string, isPrivate?: boolean) => {
      return new Workspace({
        path: `dev/${dirname}`,
        root: '/repo',
        packageJson: { name: dirname, ...(isPrivate === undefined ? {} : { private: isPrivate }) },
      })
    }
    const result = check([dev('devkit'), dev('work', false), dev('play', true), lib('array', 'node')], {
      '@fix/array': [],
    })
    await expect(result).rejects.toThrow(CheckFailedError)
    await expect(result).rejects.toThrow('2 workspaces of dev/ not private: a dev workspace is never published.')
    expect(
      lines.filter((line) => {
        return line.startsWith('ERROR')
      })
    ).toEqual([
      'ERROR dev/devkit/package.json: a workspace of dev/ is never published, so its package.json says "private": true.',
      'ERROR dev/work/package.json: a workspace of dev/ is never published, so its package.json says "private": true.',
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
