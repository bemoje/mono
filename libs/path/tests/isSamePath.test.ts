import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { isSamePath } from '../src/isSamePath'

describe(isSamePath.name, () => {
  const onPlatform = (platform: NodeJS.Platform, compare: () => boolean): boolean => {
    const own = Object.getOwnPropertyDescriptor(process, 'platform')
    Object.defineProperty(process, 'platform', { value: platform })
    try {
      return compare()
    } finally {
      // there is one: process has its platform
      Object.defineProperty(process, 'platform', own!)
    }
  }

  it('tells two directories whose names differ in case apart, but on Windows', () => {
    const differInCase = () => {
      return isSamePath('/repo/Work', '/repo/work')
    }
    expect([onPlatform('linux', differInCase), onPlatform('win32', differInCase)]).toEqual([false, true])
    expect(isSamePath('/repo/x/..', '/repo')).toBe(true)
  })
})
