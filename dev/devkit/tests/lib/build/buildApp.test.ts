import type { BuildContext } from '../../../src/lib/build/BuildContext'
import { Workspace } from '../../../src/repo/workspaces/Workspace'
import { beforeEach } from 'vitest'
import { buildApp } from '../../../src/lib/build/buildApp'
import { constants } from 'node:fs'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import upath from 'upath'
import { vi } from 'vitest'

vi.mock('fs-extra', () => {
  return { default: { copyFile: vi.fn(), ensureDir: vi.fn(), outputFile: vi.fn(), realpath: vi.fn() } }
})
vi.mock('tsup', () => {
  return { build: vi.fn() }
})
vi.mock('../../../src/lib/build/createBuildRecord')
vi.mock('../../../src/lib/build/skipUnneededBuild')
vi.mock('../../../src/lib/build/withBuildTsconfig')
vi.mock('../../../src/lib/build/clearForBuild', () => {
  return {
    clearForBuild: () => {
      return {}
    },
  }
})
vi.mock('../../../src/lib/build/createAppPublishedPackageJson', () => {
  return {
    createAppPublishedPackageJson: () => {
      return {}
    },
  }
})
vi.mock('../../../src/repo/packages/getAppBundleExternals', () => {
  return {
    getAppBundleExternals: () => {
      return { external: [], noExternal: [], problems: [] }
    },
  }
})
vi.mock('../../../src/repo/graph/getImportedPackageNames', () => {
  return {
    getImportedPackageNames: () => {
      return []
    },
  }
})
// The last step the test goes to: the files are copied before it
vi.mock('../../../src/lib/build/checkWithPublint', () => {
  return {
    checkWithPublint: () => {
      return 'stop here'
    },
  }
})

const workspace = (name: string, path: string) => {
  return new Workspace({ path, root: '/nowhere', packageJson: { name, private: true } })
}
// Nothing of it is read before the build of a private workspace is skipped
const context = { force: true } as BuildContext

describe('the build of a private workspace', () => {
  it('should be skipped for a private app, also with --force, before anything is read', async () => {
    const log = { log: vi.fn(), error: vi.fn(), line: vi.fn() }
    expect(await buildApp(workspace('tool', 'apps/tool'), context, log)).toEqual({
      status: 'skipped',
      reason: 'private',
    })
    expect(log.log).toHaveBeenCalledWith(expect.stringContaining('tool is private: it is not published'))
  })
})

describe('the files that the build of an app copies', () => {
  const log = { log: vi.fn(), error: vi.fn(), line: vi.fn() }
  const folders = new Set<string>()
  const links = new Map<string, string>()
  const build = async (copy: string[]) => {
    const packageJson = { name: 'tool', devkit: { build: { copy } } }
    const app = new Workspace({ path: 'apps/tool', root: '/nowhere', packageJson })
    return await buildApp(app, context, log)
  }
  const copied = () => {
    return vi.mocked(fs.copyFile).mock.calls.map(([from, to]) => {
      return [from, to]
    })
  }
  const readme = ['/nowhere/apps/tool/README.md', '/nowhere/apps/tool/dist/README.md']

  // As on disk: a file is copied only into a folder that is there, and a link reads as what it points to
  beforeEach(() => {
    vi.clearAllMocks()
    links.clear()
    folders.clear()
    folders.add('/nowhere/apps/tool/dist')
    vi.mocked(fs.ensureDir).mockImplementation(async (dir: string) => {
      folders.add(dir)
    })
    vi.mocked(fs.copyFile).mockImplementation(async (_from, to) => {
      if (!folders.has(upath.dirname(String(to)))) {
        throw new Error(`ENOENT: ${String(to)}`)
      }
    })
    vi.mocked(fs.realpath).mockImplementation((async (path: string) => {
      return links.get(path) ?? path
    }) as never)
  })

  it('should be those inside its folder alone, whatever devkit.build.copy names', async () => {
    await build(['../x.json', 'a/../../x.json', '/x.json', 'C:/x.json', './data/../in.json'])
    expect(copied()).toEqual([readme, ['/nowhere/apps/tool/in.json', '/nowhere/apps/tool/dist/in.json']])
  })

  it('should land in the same subfolder of the build, which is made first', async () => {
    await build(['data/deep/x.json'])
    expect(copied()).toContainEqual([
      '/nowhere/apps/tool/data/deep/x.json',
      '/nowhere/apps/tool/dist/data/deep/x.json',
    ])
  })

  it('should replace nothing that the build writes, and land on each file once', async () => {
    const written = ['package.json', 'Package.JSON', 'README.md', 'tool.cjs', 'tool.cjs.map', 'tool.mjs']
    await build([...written, '.build-record.json', 'package.json/x', 'x.json', './X.json'])
    expect(copied()).toEqual([readme, ['/nowhere/apps/tool/x.json', '/nowhere/apps/tool/dist/x.json']])
  })

  it('should be copied only where the build has no file, so that no output of another name is replaced', async () => {
    await build(['x.json'])
    expect(vi.mocked(fs.copyFile).mock.calls.at(-1)?.[2]).toBe(constants.COPYFILE_EXCL)
  })

  it('should be read from the file a link points to, when that is inside the folder of the app', async () => {
    links.set('/nowhere/apps/tool/alias.json', '/nowhere/apps/tool/real.json')
    await build(['alias.json'])
    expect(copied()).toContainEqual(['/nowhere/apps/tool/real.json', '/nowhere/apps/tool/dist/alias.json'])
  })

  it('should fail the build for a link that leaves the folder of the app', async () => {
    links.set('/nowhere/apps/tool/link.json', '/nowhere/apps/secret.json')
    expect(await build(['link.json'])).toEqual({ status: 'failed' })
    expect(copied()).toEqual([readme])
    expect(log.error).toHaveBeenCalledWith(expect.stringContaining('apps/tool/link.json is a link'))
  })
})
