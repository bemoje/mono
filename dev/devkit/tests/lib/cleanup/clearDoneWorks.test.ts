import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { clearDoneWorks } from '../../../src/lib/cleanup/clearDoneWorks'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import repo from '../../../../../repo.config.ts'
import upath from 'upath'
import { vi } from 'vitest'

vi.mock('fs-extra', () => {
  return { default: { readdir: vi.fn(), remove: vi.fn(), rmdir: vi.fn(), stat: vi.fn() } }
})
// run from a worktree, git still names the main checkout
vi.mock('@bemoje/run/runProgramSync', () => {
  return {
    runProgramSync: () => {
      return { stdout: '/repo/.git\n' }
    },
  }
})
vi.mock('../../../src/repo/files/resolveRemovable', () => {
  return {
    resolveRemovable: (_dirpath: string, path: string) => {
      return path
    },
  }
})

const DONE = upath.join('/repo', repo.root.doneWorks)
const NOW = Date.UTC(2026, 0, 1)
const HOUR_MS = 60 * 60 * 1000
const OLD = HOUR_MS + 1

// A file is the ms since it was changed
type Node = number | 'directory' | 'link'

let tree: Map<string, Node>

function plant(nodes: Record<string, Node>): void {
  tree = new Map([[DONE, 'directory']])
  for (const [path, node] of Object.entries(nodes)) {
    tree.set(`${DONE}/${path}`, node)
  }
}

function left(): string[] {
  return [...tree.keys()].map((path) => {
    return upath.relative(DONE, path)
  })
}

function errorOf(code: string): Error {
  return Object.assign(new Error(code), { code })
}

function nodeAt(path: string): Node {
  const node = tree.get(path)
  if (node === undefined) {
    throw errorOf('ENOENT')
  }
  return node
}

async function readdir(dirpath: string, options?: { withFileTypes: true }): Promise<unknown[]> {
  nodeAt(dirpath)
  const children = [...tree].filter(([path]) => {
    return upath.dirname(path) === dirpath
  })
  return children.map(([path, node]) => {
    const name = upath.basename(path)
    const entry = {
      name,
      isDirectory: () => {
        return node === 'directory'
      },
      isFile: () => {
        return typeof node === 'number'
      },
    }
    return options ? entry : name
  })
}

async function removedPaths(): Promise<string[]> {
  const onRemoval = vi.fn()
  await clearDoneWorks(onRemoval)
  return onRemoval.mock.calls.map(([{ path, error }]) => {
    return [upath.relative(DONE, path) || 'done works', error].filter(Boolean).join(': ')
  })
}

describe(clearDoneWorks.name, () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(NOW)
    vi.resetAllMocks()
    vi.mocked(fs.readdir).mockImplementation(readdir as never)
    vi.mocked(fs.stat).mockImplementation((async (path: string) => {
      return { ctimeMs: NOW - Number(nodeAt(path)) }
    }) as never)
    vi.mocked(fs.remove).mockImplementation((async (path: string) => {
      tree.delete(path)
    }) as never)
    vi.mocked(fs.rmdir).mockImplementation((async (path: string) => {
      tree.delete(path)
    }) as never)
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('should delete at any depth each file of another extension changed more than an hour ago', async () => {
    plant({
      'gate.log': OLD,
      'w': 'directory',
      'w/deep': 'directory',
      'w/deep/shot.png': OLD,
      'w/deep/.hidden': OLD,
      'w/spec.md': OLD,
      'w/probe.mjs': OLD,
      'w/probe.cjs': OLD,
      'w/probe.ts': OLD,
      'w/probe.mts': OLD,
      'w/probe.cts': OLD,
      'w/new.log': HOUR_MS,
      'w/link': 'link',
    })

    expect(await removedPaths()).toEqual(['gate.log', 'w/deep/shot.png', 'w/deep/.hidden', 'w/deep'])
    expect(left()).toEqual([
      '',
      'w',
      'w/spec.md',
      'w/probe.mjs',
      'w/probe.cjs',
      'w/probe.ts',
      'w/probe.mts',
      'w/probe.cts',
      'w/new.log',
      'w/link',
    ])
  })

  it('should delete empty directories deepest first, and keep the directory of the done works', async () => {
    plant({ 'a': 'directory', 'a/b': 'directory', 'a/b/c': 'directory', 'a/b/c/gate.log': OLD })

    expect(await removedPaths()).toEqual(['a/b/c/gate.log', 'a/b/c', 'a/b', 'a'])
    expect(left()).toEqual([''])
  })

  it('should do nothing when there are no done works', async () => {
    tree = new Map()

    expect(await removedPaths()).toEqual([])
  })

  it('should say nothing of a file gone since it was listed, and go on', async () => {
    plant({ 'gone.log': OLD, 'gate.log': OLD })
    vi.mocked(fs.stat).mockRejectedValueOnce(errorOf('ENOENT') as never)

    expect(await removedPaths()).toEqual(['gate.log'])
  })

  it('should name what it cannot delete or read, and go on', async () => {
    plant({ 'w': 'directory', 'w/locked.log': OLD, 'gate.log': OLD })
    vi.mocked(fs.remove).mockRejectedValueOnce(errorOf('EPERM') as never)

    expect(await removedPaths()).toEqual(['w/locked.log: EPERM', 'gate.log'])

    vi.mocked(fs.readdir).mockRejectedValueOnce(errorOf('EACCES') as never)

    expect(await removedPaths()).toEqual(['done works: EACCES'])
  })
})
