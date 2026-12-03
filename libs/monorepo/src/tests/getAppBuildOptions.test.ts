import { createTestWorkspace } from '../internal/createTestGraph'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getAppBuildOptions } from '../getAppBuildOptions'
import { it } from 'vitest'

const app = (devkit: unknown) => createTestWorkspace('@fix/app', 'apps/app', { devkit })
const none = { bundleDependencies: false, external: [], optionalImport: [], copy: [] }

describe(getAppBuildOptions.name, () => {
  it('should read the build options of an app from the devkit field of its package.json', () => {
    expect(
      getAppBuildOptions(
        app({
          build: {
            bundleDependencies: true,
            external: ['typescript'],
            optionalImport: ['tsup'],
            copy: ['schema.json'],
          },
        })
      )
    ).toEqual({
      options: {
        bundleDependencies: true,
        external: ['typescript'],
        optionalImport: ['tsup'],
        copy: ['schema.json'],
      },
      problems: [],
    })
  })

  it('should give the defaults for what is not set', () => {
    expect(getAppBuildOptions(createTestWorkspace('@fix/app', 'apps/app'))).toEqual({
      options: none,
      problems: [],
    })
    expect(getAppBuildOptions(app({})).options).toEqual(none)
    expect(getAppBuildOptions(app({ build: { copy: ['a.json'] } })).options).toEqual({ ...none, copy: ['a.json'] })
  })

  it('should take the platform a workspace declares in the same field (getLibPlatform reads it)', () => {
    expect(getAppBuildOptions(app({ platform: 'node' }))).toEqual({ options: none, problems: [] })
  })

  it('should not throw for a key it does not know: it leaves it out, with the problem that names the workspace and the key', () => {
    expect(getAppBuildOptions(app({ build: { extrnal: ['a'], copy: ['a.json'] } }))).toEqual({
      options: { ...none, copy: ['a.json'] },
      problems: [
        {
          file: 'apps/app/package.json',
          key: 'devkit.build.extrnal',
          message:
            'apps/app/package.json (@fix/app): devkit.build.extrnal is unknown to this version of devkit, which leaves it out. It knows: bundleDependencies, external, optionalImport, copy.',
        },
      ],
    })
  })

  it('should not throw for a value of the wrong type: the default, with the problem that names the workspace and the key', () => {
    const keysOf = (devkit: unknown) => {
      const { options, problems } = getAppBuildOptions(app(devkit))
      expect(options).toEqual(none)
      return problems.map((problem) => problem.message)
    }
    expect(keysOf('yes')).toEqual(['apps/app/package.json (@fix/app): devkit has to be an object.'])
    expect(keysOf({ build: [] })).toEqual(['apps/app/package.json (@fix/app): devkit.build has to be an object.'])
    expect(keysOf({ build: { bundleDependencies: 'yes', external: 'typescript', copy: ['a', 1] } })).toEqual([
      'apps/app/package.json (@fix/app): devkit.build.bundleDependencies has to be true or false.',
      'apps/app/package.json (@fix/app): devkit.build.external has to be a list of strings.',
      'apps/app/package.json (@fix/app): devkit.build.copy has to be a list of strings.',
    ])
  })

  it('should leave the problems of the other settings to their readers', () => {
    expect(getAppBuildOptions(app({ platform: 'browser', biuld: {} }))).toEqual({ options: none, problems: [] })
  })
})
