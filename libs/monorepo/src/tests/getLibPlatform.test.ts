import { createTestWorkspace } from '../internal/createTestGraph'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getLibPlatform } from '../getLibPlatform'
import { it } from 'vitest'

const lib = (devkit: unknown) => createTestWorkspace('@fix/lib', 'libs/lib', { devkit })

describe(getLibPlatform.name, () => {
  it('should read the platform a lib declares in the devkit field of its package.json', () => {
    expect(getLibPlatform(lib({ platform: 'node' }))).toEqual({ platform: 'node', problems: [] })
    expect(getLibPlatform(lib({ platform: 'neutral' }))).toEqual({ platform: 'neutral', problems: [] })
  })

  it('should be undefined when the lib declares none', () => {
    expect(getLibPlatform(createTestWorkspace('@fix/lib', 'libs/lib')).platform).toBeUndefined()
    expect(getLibPlatform(lib({})).platform).toBeUndefined()
    expect(getLibPlatform(lib({ build: {} })).platform).toBeUndefined()
  })

  it('should not throw for any other value: undefined, with the problem that names the workspace, the value and the platforms', () => {
    expect(getLibPlatform(lib({ platform: 'browser' }))).toEqual({
      platform: undefined,
      problems: [
        {
          file: 'libs/lib/package.json',
          key: 'devkit.platform',
          message:
            'libs/lib/package.json (@fix/lib): devkit.platform is "browser", which is not a platform. It knows: node, neutral.',
        },
      ],
    })
    expect(getLibPlatform(lib('yes')).problems.map((problem) => problem.key)).toEqual(['devkit'])
  })

  it('should leave the problems of the other settings to their readers', () => {
    expect(getLibPlatform(lib({ platform: 'node', biuld: {}, build: { copy: 1 } }))).toEqual({
      platform: 'node',
      problems: [],
    })
  })
})
