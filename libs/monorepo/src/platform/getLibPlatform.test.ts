import { createTestWorkspace } from '../internal/createTestGraph'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getLibPlatform } from './getLibPlatform'
import { it } from 'vitest'

const lib = (devkit: unknown) => createTestWorkspace('@fix/lib', 'libs/lib', { devkit })

describe(getLibPlatform.name, () => {
  it('should read the platform a lib declares in the devkit field of its package.json', () => {
    expect(getLibPlatform(lib({ platform: 'node' }))).toBe('node')
    expect(getLibPlatform(lib({ platform: 'neutral' }))).toBe('neutral')
  })

  it('should be undefined when the lib declares none', () => {
    expect(getLibPlatform(createTestWorkspace('@fix/lib', 'libs/lib'))).toBeUndefined()
    expect(getLibPlatform(lib({}))).toBeUndefined()
    expect(getLibPlatform(lib({ build: {} }))).toBeUndefined()
  })

  it('should throw for any other value, and name the workspace, the value and the platforms it knows', () => {
    expect(() => getLibPlatform(lib({ platform: 'browser' }))).toThrow(
      'libs/lib/package.json (@fix/lib): devkit.platform is "browser", which is not a platform. It knows: node, neutral.'
    )
    expect(() => getLibPlatform(lib({ platform: null }))).toThrow(
      'libs/lib/package.json (@fix/lib): devkit.platform is null, which is not a platform. It knows: node, neutral.'
    )
  })
})
