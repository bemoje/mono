import { createTestWorkspace } from '../internal/createTestGraph'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getDevkitSettings } from '../getDevkitSettings'
import { it } from 'vitest'

const app = (devkit: unknown) => createTestWorkspace('@fix/app', 'apps/app', { devkit })
const problem = (key: string, text: string) => {
  return {
    file: 'apps/app/package.json',
    key,
    message: `apps/app/package.json (@fix/app): ${text}`,
  }
}

describe(getDevkitSettings.name, () => {
  it('should read the settings of devkit, with no problem', () => {
    const devkit = {
      platform: 'node',
      build: { bundleDependencies: true, external: ['a'], optionalImport: [], copy: [] },
    }
    expect(getDevkitSettings(app(devkit))).toEqual({ settings: devkit, problems: [] })
    expect(getDevkitSettings(createTestWorkspace('@fix/app', 'apps/app'))).toEqual({ settings: {}, problems: [] })
  })

  it('should leave out a key it does not know, as unknown to this version of devkit, and keep the rest', () => {
    expect(getDevkitSettings(app({ biuld: {}, platform: 'neutral' }))).toEqual({
      settings: { platform: 'neutral' },
      problems: [
        problem(
          'devkit.biuld',
          'devkit.biuld is unknown to this version of devkit, which leaves it out. It knows: build, platform.'
        ),
      ],
    })
    expect(getDevkitSettings(app({ build: { extrnal: ['a'], copy: ['c.json'] } }))).toEqual({
      settings: { build: { copy: ['c.json'] } },
      problems: [
        problem(
          'devkit.build.extrnal',
          'devkit.build.extrnal is unknown to this version of devkit, which leaves it out. It knows: bundleDependencies, external, optionalImport, copy.'
        ),
      ],
    })
  })

  it('should leave out a value of the wrong form, as if it were not there, and say what it has to be', () => {
    expect(getDevkitSettings(app('yes'))).toEqual({
      settings: {},
      problems: [problem('devkit', 'devkit has to be an object.')],
    })
    expect(getDevkitSettings(app({ build: [] })).problems).toEqual([
      problem('devkit.build', 'devkit.build has to be an object.'),
    ])
    expect(
      getDevkitSettings(
        app({
          platform: 'browser',
          build: { bundleDependencies: 'yes', external: 'a', copy: ['a', 1], optionalImport: ['b'] },
        })
      )
    ).toEqual({
      settings: { build: { optionalImport: ['b'] } },
      problems: [
        problem(
          'devkit.platform',
          'devkit.platform is "browser", which is not a platform. It knows: node, neutral.'
        ),
        problem('devkit.build.bundleDependencies', 'devkit.build.bundleDependencies has to be true or false.'),
        problem('devkit.build.external', 'devkit.build.external has to be a list of strings.'),
        problem('devkit.build.copy', 'devkit.build.copy has to be a list of strings.'),
      ],
    })
    expect(getDevkitSettings(app({ platform: null })).problems).toEqual([
      problem('devkit.platform', 'devkit.platform is null, which is not a platform. It knows: node, neutral.'),
    ])
  })
})
