import { describe } from 'vitest'
import { expect } from 'vitest'
import { inheritStaticMembers } from '../inheritStaticMembers'
import { it } from 'vitest'

describe('inheritStaticMembers', () => {
  it('should copy static members from source to target', () => {
    class Source {
      static sourceMethod() {
        return 'sourceMethod'
      }
    }

    class Target {}

    inheritStaticMembers(Target, Source)

    expect((Target as any).sourceMethod()).toBe('sourceMethod')
  })

  it('should not copy ignored keys', () => {
    class Source {
      static sourceMethod() {
        return 'sourceMethod'
      }
    }

    class Target {}

    inheritStaticMembers(Target, Source, ['sourceMethod'])

    expect((Target as any).sourceMethod).toBeUndefined()
  })

  it('should not overwrite existing static members in target', () => {
    class Source {
      static sourceMethod() {
        return 'sourceMethod'
      }
    }

    class Target {
      static sourceMethod() {
        return 'targetMethod'
      }
    }

    inheritStaticMembers(Target, Source)

    expect((Target as any).sourceMethod()).toBe('targetMethod')
  })
})

describe('inheritStaticMembers, a source that names a key it does not have', () => {
  it('should copy the members that are there and leave out the one that is not', () => {
    // A Proxy may name a key in ownKeys for which it then gives no descriptor
    class Plain {
      static real() {
        return 'real'
      }
    }
    const Source = new Proxy(Plain, {
      ownKeys: (target) => {
        return [...Reflect.ownKeys(target), 'ghost']
      },
    })
    class Target {}

    inheritStaticMembers(Target, Source)

    expect((Target as any).real()).toBe('real')
    expect('ghost' in Target).toBe(false)
  })
})
