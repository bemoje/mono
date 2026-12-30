import type { BuildContext } from '../lib/build/BuildContext'
import { Workspace } from '../repo/workspaces/Workspace'
import { buildApp } from '../lib/build/buildApp'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import { vi } from 'vitest'

vi.mock('fs-extra', () => {
  return { default: { copyFile: vi.fn(), outputFile: vi.fn() } }
})
vi.mock('tsup', () => {
  return { build: vi.fn() }
})
vi.mock('../lib/build/createBuildRecord')
vi.mock('../lib/build/skipUnneededBuild')
vi.mock('../lib/build/withBuildTsconfig')
vi.mock('../lib/build/clearForBuild', () => {
  return {
    clearForBuild: () => {
      return {}
    },
  }
})
vi.mock('../lib/build/createAppPublishedPackageJson', () => {
  return {
    createAppPublishedPackageJson: () => {
      return {}
    },
  }
})
vi.mock('../repo/packages/getAppBundleExternals', () => {
  return {
    getAppBundleExternals: () => {
      return { external: [], noExternal: [], problems: [] }
    },
  }
})
vi.mock('../repo/graph/getImportedPackageNames', () => {
  return {
    getImportedPackageNames: () => {
      return []
    },
  }
})
// The last step the test goes to: the files are copied before it
vi.mock('../lib/build/checkWithPublint', () => {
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
  it('should be those inside its folder alone, whatever devkit.build.copy names', async () => {
    const copy = ['../x.json', 'a/../../x.json', '/x.json', 'C:/x.json', './data/../in.json']
    const packageJson = { name: 'tool', devkit: { build: { copy } } }
    const app = new Workspace({ path: 'apps/tool', root: '/nowhere', packageJson })
    await buildApp(app, context, { log: vi.fn(), error: vi.fn(), line: vi.fn() })
    expect(vi.mocked(fs.copyFile).mock.calls).toEqual([
      ['/nowhere/apps/tool/README.md', '/nowhere/apps/tool/dist/README.md'],
      ['/nowhere/apps/tool/in.json', '/nowhere/apps/tool/dist/in.json'],
    ])
  })
})
