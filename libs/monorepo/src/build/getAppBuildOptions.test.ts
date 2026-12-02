import { createTestWorkspace } from '../internal/createTestGraph'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getAppBuildOptions } from './getAppBuildOptions'
import { it } from 'vitest'

const app = (devkit: unknown) => createTestWorkspace('@fix/app', 'apps/app', { devkit })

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
      bundleDependencies: true,
      external: ['typescript'],
      optionalImport: ['tsup'],
      copy: ['schema.json'],
    })
  })

  it('should give the defaults for what is not set', () => {
    const none = { bundleDependencies: false, external: [], optionalImport: [], copy: [] }
    expect(getAppBuildOptions(createTestWorkspace('@fix/app', 'apps/app'))).toEqual(none)
    expect(getAppBuildOptions(app({}))).toEqual(none)
    expect(getAppBuildOptions(app({ build: { copy: ['a.json'] } }))).toEqual({ ...none, copy: ['a.json'] })
  })

  it('should take the platform a workspace declares in the same field (getLibPlatform reads it)', () => {
    const none = { bundleDependencies: false, external: [], optionalImport: [], copy: [] }
    expect(getAppBuildOptions(app({ platform: 'node' }))).toEqual(none)
  })

  it('should throw for a key it does not know, and name the workspace and the key', () => {
    expect(() => getAppBuildOptions(app({ biuld: {} }))).toThrow(
      'apps/app/package.json (@fix/app): devkit.biuld is not a setting of devkit. It knows: build, platform.'
    )
    expect(() => getAppBuildOptions(app({ build: { extrnal: ['a'] } }))).toThrow(
      'apps/app/package.json (@fix/app): devkit.build.extrnal is not a setting of devkit. It knows: bundleDependencies, external, optionalImport, copy.'
    )
  })

  it('should throw for a value of the wrong type, and name the workspace and the key', () => {
    expect(() => getAppBuildOptions(app('yes'))).toThrow(
      'apps/app/package.json (@fix/app): devkit has to be an object.'
    )
    expect(() => getAppBuildOptions(app({ build: [] }))).toThrow(
      'apps/app/package.json (@fix/app): devkit.build has to be an object.'
    )
    expect(() => getAppBuildOptions(app({ build: { bundleDependencies: 'yes' } }))).toThrow(
      'apps/app/package.json (@fix/app): devkit.build.bundleDependencies has to be true or false.'
    )
    expect(() => getAppBuildOptions(app({ build: { external: 'typescript' } }))).toThrow(
      'apps/app/package.json (@fix/app): devkit.build.external has to be a list of strings.'
    )
    expect(() => getAppBuildOptions(app({ build: { copy: ['a', 1] } }))).toThrow(
      'apps/app/package.json (@fix/app): devkit.build.copy has to be a list of strings.'
    )
  })
})
