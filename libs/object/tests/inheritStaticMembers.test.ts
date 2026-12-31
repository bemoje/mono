import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { inheritStaticMembers } from '../src/inheritStaticMembers'
import { it } from 'vitest'

describe(inheritStaticMembers.name, () => {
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

describe('inheritStaticMembers, what a source can be', () => {
  it('should take an abstract class as source and as target', () => {
    abstract class Source {
      static hello() {
        return 'hello'
      }
    }
    abstract class Target {}

    const result = inheritStaticMembers(Target, Source)

    expectTypeOf(result).toEqualTypeOf<typeof Target>()
    expect((Target as any).hello()).toBe('hello')
  })

  it('should copy only what the source itself declares', () => {
    class Base {
      static inherited() {}
    }
    class Source extends Base {
      static own() {}
    }
    class Target {}
    inheritStaticMembers(Target, Source)
    expect(Object.hasOwn(Target, 'own')).toBe(true)
    expect('inherited' in Target).toBe(false)
  })

  it('should copy a method that reads a static #private member through `this`, which throws on the target', () => {
    class Source {
      static #secret = 1
      static reveal() {
        return this.#secret
      }
    }
    class Target {}
    inheritStaticMembers(Target, Source)
    expect(() => {
      return (Target as any).reveal()
    }).toThrow(TypeError)
  })
})
