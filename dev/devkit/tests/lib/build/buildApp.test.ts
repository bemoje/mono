import type { BuildContext } from '../../../src/lib/build/BuildContext'
import type { BuildOutcome } from '../../../src/lib/build/BuildOutcome'
import { Workspace } from '../../../src/repo/workspaces/Workspace'
import { beforeEach } from 'vitest'
import { buildApp } from '../../../src/lib/build/buildApp'
import { constants } from 'node:fs'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import * as tsup from 'tsup'
import upath from 'upath'
import { vi } from 'vitest'
import { withBuildTsconfig } from '../../../src/lib/build/withBuildTsconfig'

vi.mock('fs-extra', () => {
  return { default: { copyFile: vi.fn(), ensureDir: vi.fn(), outputFile: vi.fn(), realpathSync: vi.fn() } }
})
// The files of the build directory: those the mocks below wrote
const written = new Set<string>()
vi.mock('glob', () => {
  return {
    globSync: (_pattern: string, { cwd }: { cwd: string }) => {
      return [...written]
        .filter((file) => {
          return file.startsWith(`${cwd}/`)
        })
        .map((file) => {
          return file.slice(cwd.length + 1)
        })
    },
  }
})
vi.mock('tsup', () => {
  return { build: vi.fn() }
})
vi.mock('../../../src/repo/files/resolveWritable', () => {
  return {
    resolveWritable: (_dirpath: string, path: string) => {
      return path
    },
  }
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
vi.mock('../../../src/repo/workspaces/getWorkspaces', () => {
  return {
    getWorkspaces: () => {
      return []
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
vi.mock('../../../src/lib/build/checkPackedBuild', () => {
  return {
    checkPackedBuild: () => {
      return 'stop here'
    },
  }
})

const workspace = (name: string, path: string) => {
  return new Workspace({ path, root: '/nowhere', packageJson: { name, private: true } })
}
// Nothing of it is read before the build of a private workspace is skipped
const context = { force: true, rootPackageJson: {} } as BuildContext

// What tsup writes beside the bundle
let assets: string[] = []
const links = new Map<string, string>()
const directories = new Set<string>()
const log = { log: vi.fn(), error: vi.fn(), line: vi.fn() }
const build = async (copy: string[] = []) => {
  const packageJson = { name: 'tool', devkit: { build: { copy } } }
  const app = new Workspace({ path: 'apps/tool', root: '/nowhere', packageJson })
  return await buildApp(app, context, log)
}
const published = () => {
  const [, json] = vi.mocked(fs.outputFile).mock.calls.find(([file]) => {
    return String(file).endsWith('/dist/package.json')
  })!
  return JSON.parse(String(json)) as { files: string[] }
}

// As on disk: a file is copied only into a directory that is there, and a link reads as what it points to
beforeEach(() => {
  vi.clearAllMocks()
  assets = []
  links.clear()
  written.clear()
  directories.clear()
  directories.add('/nowhere/apps/tool/dist')
  vi.mocked(tsup.build).mockImplementation(async () => {
    for (const file of ['tool.cjs', 'tool.cjs.map', ...assets]) {
      written.add(`/nowhere/apps/tool/dist/${file}`)
    }
  })
  vi.mocked(withBuildTsconfig).mockImplementation(async (_dir, _options, run) => {
    return await run('tsconfig.json')
  })
  vi.mocked(fs.outputFile).mockImplementation((async (file: string) => {
    written.add(file)
  }) as never)
  vi.mocked(fs.ensureDir).mockImplementation(async (dir: string) => {
    directories.add(dir)
  })
  vi.mocked(fs.copyFile).mockImplementation(async (_from, to) => {
    if (!directories.has(upath.dirname(String(to)))) {
      throw new Error(`ENOENT: ${String(to)}`)
    }
    written.add(String(to))
  })
  vi.mocked(fs.realpathSync).mockImplementation(((path: string) => {
    return links.get(path) ?? path
  }) as never)
})

describe('the files that the build of an app publishes', () => {
  it('should be every file the build wrote, also one that the bundle loads when it runs', async () => {
    assets = ['tool.css', 'icon-AB12.png', 'addon-CD34.node']
    await build(['data/x.json'])
    expect(published().files).toEqual([
      'addon-CD34.node',
      'data/x.json',
      'icon-AB12.png',
      'tool.cjs',
      'tool.cjs.map',
      'tool.css',
      'tool.mjs',
    ])
  })

  it('should be named as literals, where npm would read a name as a pattern', async () => {
    assets = ['icon[1]-AB12.png']
    await build(['!x.json', '{a,b}.json'])
    expect(published().files).toEqual(
      expect.arrayContaining([String.raw`icon\[1\]-AB12.png`, String.raw`\!x.json`, String.raw`\{a,b\}.json`])
    )
  })

  it('should fail the build for an entry file that is a link out of the directory of the app', async () => {
    links.set('/nowhere/apps/tool/src/tool.ts', '/nowhere/apps/secret.ts')
    links.set('/nowhere/apps/tool/src/main.ts', '/nowhere/apps/secret.ts')
    expect(await build()).toEqual({ status: 'failed' })
    expect(tsup.build).not.toHaveBeenCalled()
  })
})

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
  const copied = () => {
    return vi.mocked(fs.copyFile).mock.calls.map(([from, to]) => {
      return [from, to]
    })
  }
  const readme = ['/nowhere/apps/tool/README.md', '/nowhere/apps/tool/dist/README.md']

  it('should be those inside its directory alone, whatever devkit.build.copy names', async () => {
    await build(['../x.json', 'a/../../x.json', '/x.json', 'C:/x.json', './data/../in.json'])
    expect(copied()).toEqual([readme, ['/nowhere/apps/tool/in.json', '/nowhere/apps/tool/dist/in.json']])
  })

  it('should land in the same subdirectory of the build, which is made first', async () => {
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

  it('should be read from the file a link points to, when that is inside the directory of the app', async () => {
    links.set('/nowhere/apps/tool/alias.json', '/nowhere/apps/tool/real.json')
    await build(['alias.json'])
    expect(copied()).toContainEqual(['/nowhere/apps/tool/real.json', '/nowhere/apps/tool/dist/alias.json'])
  })

  it('should fail the build for a link that leaves the directory of the app', async () => {
    links.set('/nowhere/apps/tool/link.json', '/nowhere/apps/secret.json')
    expect(await build(['link.json'])).toEqual({ status: 'failed' })
    expect(copied()).toEqual([readme])
    expect(log.error).toHaveBeenCalledWith(
      expect.stringContaining('apps/tool/link.json leads to /nowhere/apps/secret.json')
    )
  })

  it('should give how the build ended', () => {
    expectTypeOf(buildApp).returns.resolves.toEqualTypeOf<BuildOutcome>()
  })
})
