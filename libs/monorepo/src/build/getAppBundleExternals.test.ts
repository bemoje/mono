import type { Workspace } from '../workspace/Workspace'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getAppBundleExternals } from './getAppBundleExternals'
import { it } from 'vitest'

const workspace = (name: string, relativePath: string, packageJson: object = {}): Workspace => {
  return {
    name,
    path: `/repo/${relativePath}`,
    relativePath,
    origin: relativePath.split('/')[0],
    packageJson: { name, ...packageJson },
  }
}
const lib = workspace('@fix/a', 'libs/a')
const app = workspace('app', 'apps/app', {
  dependencies: { 'ext-one': '^1.0.0', 'ext-two': '^2.0.0', '@fix/a': 'workspace:^' },
})
const workspaces = [lib, app]

describe(getAppBundleExternals.name, () => {
  it('should leave every dependency outside, and take every workspace in', () => {
    expect(getAppBundleExternals({ workspace: app, workspaces })).toEqual({
      external: ['ext-one', 'ext-two'],
      noExternal: ['@fix/a', 'app'],
      problems: [],
    })
  })

  it('should take the dependencies in too when bundling them, all but the external ones', () => {
    expect(
      getAppBundleExternals({ workspace: app, workspaces, bundleDependencies: true, external: ['ext-two'] })
    ).toEqual({ external: ['ext-two'], noExternal: ['ext-one', '@fix/a', 'app'], problems: [] })
  })

  const problem = (text: string) => {
    return {
      file: 'apps/app/package.json',
      key: 'devkit.build.external',
      message: `apps/app/package.json (app): devkit.build.external: ${text}`,
    }
  }

  it('should not throw for an external that is a workspace of the repo: it is left out, with the problem', () => {
    expect(
      getAppBundleExternals({
        workspace: app,
        workspaces,
        bundleDependencies: true,
        external: ['@fix/a', 'ext-two'],
      })
    ).toEqual({
      external: ['ext-two'],
      noExternal: ['ext-one', '@fix/a', 'app'],
      problems: [problem('"@fix/a" is a workspace of this repo: it is always bundled, so it cannot be external.')],
    })
  })

  it('should not throw for an external that is not a dependency, with or without bundling the dependencies: it is left out, with the problem', () => {
    for (const bundleDependencies of [true, false]) {
      expect(
        getAppBundleExternals({ workspace: app, workspaces, bundleDependencies, external: ['not-a-dep'] })
      ).toEqual({
        ...getAppBundleExternals({ workspace: app, workspaces, bundleDependencies }),
        problems: [problem('"not-a-dep" has to be listed in the dependencies of apps/app/package.json.')],
      })
    }
  })

  it('should take an app without dependencies', () => {
    expect(getAppBundleExternals({ workspace: lib, workspaces })).toEqual({
      external: [],
      noExternal: ['@fix/a', 'app'],
      problems: [],
    })
  })
})
