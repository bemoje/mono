import { createTestWorkspace } from '../../helpers/createTestWorkspace'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getAppBundleExternals } from '../../../src/repo/packages/getAppBundleExternals'
import { getWorkspaces } from '../../../src/repo/workspaces/getWorkspaces'
import { it } from 'vitest'
import { vi } from 'vitest'

const lib = createTestWorkspace('@fix/a', 'libs/a')
const app = createTestWorkspace('app', 'apps/app', {
  dependencies: { 'ext-one': '^1.0.0', 'ext-two': '^2.0.0', '@fix/a': 'workspace:^' },
})
vi.mock('../../../src/repo/workspaces/getWorkspaces')
vi.mocked(getWorkspaces).mockReturnValue([lib, app])

describe(getAppBundleExternals.name, () => {
  it('should leave every dependency outside, and take every workspace in', () => {
    expect(getAppBundleExternals({ workspace: app })).toEqual({
      external: ['ext-one', 'ext-two'],
      noExternal: ['@fix/a', 'app'],
      problems: [],
    })
  })

  it('should take the dependencies in too when bundling them, all but the external ones', () => {
    expect(getAppBundleExternals({ workspace: app, bundleDependencies: true, external: ['ext-two'] })).toEqual({
      external: ['ext-two'],
      noExternal: ['ext-one', '@fix/a', 'app'],
      problems: [],
    })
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
      expect(getAppBundleExternals({ workspace: app, bundleDependencies, external: ['not-a-dep'] })).toEqual({
        ...getAppBundleExternals({ workspace: app, bundleDependencies }),
        problems: [problem('"not-a-dep" has to be listed in the dependencies of apps/app/package.json.')],
      })
    }
  })

  it('should count as a dependency only what the package.json itself lists', () => {
    const external = ['constructor', 'toString']
    expect(getAppBundleExternals({ workspace: app, bundleDependencies: true, external })).toMatchObject({
      external: [],
      problems: external.map((name) => {
        return problem(`"${name}" has to be listed in the dependencies of apps/app/package.json.`)
      }),
    })
  })

  it('should take an app without dependencies', () => {
    expect(getAppBundleExternals({ workspace: lib })).toEqual({
      external: [],
      noExternal: ['@fix/a', 'app'],
      problems: [],
    })
  })
})
