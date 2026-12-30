import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { memoizeSync } from '../src/memoizeSync'
import { vi } from 'vitest'

describe(memoizeSync.name, () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('should memoized the function on the target object', () => {
    let wasCalled = false

    class A {
      constructor(readonly name: string) {}

      @memoizeSync()
      value() {
        wasCalled = true
        return this.name
      }
    }

    const a1 = new A('1')
    const a2 = new A('2')

    expect(wasCalled).toBe(false)
    expect(a1.value()).toBe('1')
    expect(wasCalled).toBe(true)
    expect(a2.value()).toBe('2')

    wasCalled = false
    expect(wasCalled).toBe(false)
    expect(a1.value()).toBe('1')
    expect(wasCalled).toBe(false)
  })

  it('should ignore this when memoized with instancesShareCache=true', () => {
    class A {
      constructor(readonly name: string) {}

      @memoizeSync({ instancesShareCache: true })
      value() {
        return this.name
      }
    }

    const a1 = new A('1')
    const a2 = new A('2')

    expect(a1.value()).toBe('1')
    expect(a2.value()).toBe('1')
  })

  it('should throw an error if "value" is not a function', () => {
    const target = {}
    const key = 'prop'
    const descriptor = {}

    expect(() => {
      memoizeSync()(target, key, descriptor)
    }).toThrow('"value" not a function')
  })

  it('should throw an error if descriptor is undefined', () => {
    expect(() => {
      memoizeSync()({}, 'prop', undefined as any)
    }).toThrow('descriptor is undefined')
  })

  it('should accept a numeric maxAge', () => {
    let c = 0
    class A {
      @memoizeSync(60000)
      value() {
        return ++c
      }
    }
    const a = new A()
    expect(a.value()).toBe(1)
    expect(a.value()).toBe(1)
  })

  it('should accept a string maxAge', () => {
    let c = 0
    class A {
      @memoizeSync('1h')
      value() {
        return ++c
      }
    }
    const a = new A()
    expect(a.value()).toBe(1)
    expect(a.value()).toBe(1)
  })

  it('should call again once the value is of the maxAge, also when it is one of the options', () => {
    vi.useFakeTimers()
    let calls = 0
    class A {
      @memoizeSync('50ms')
      byText() {
        return ++calls
      }

      @memoizeSync({ maxAge: 50 })
      byOption() {
        return ++calls
      }
    }
    const a = new A()
    expect([a.byText(), a.byOption()]).toEqual([1, 2])
    vi.advanceTimersByTime(49)
    expect([a.byText(), a.byOption()]).toEqual([1, 2])
    vi.advanceTimersByTime(1)
    expect([a.byText(), a.byOption()]).toEqual([3, 4])
  })

  it('should keep a value when the maxAge is left out of the options or undefined', () => {
    vi.useFakeTimers()
    let calls = 0
    class A {
      @memoizeSync({})
      leftOut() {
        return ++calls
      }

      @memoizeSync({ maxAge: undefined })
      notDefined() {
        return ++calls
      }
    }
    const a = new A()
    expect([a.leftOut(), a.notDefined()]).toEqual([1, 2])
    vi.advanceTimersByTime(2 ** 31)
    expect([a.leftOut(), a.notDefined()]).toEqual([1, 2])
  })

  it('should throw for a maxAge that is no time or that no timer can wait, also as one of the options', () => {
    for (const maxAge of ['nonsense', '', '10', '-5 min', '30 days', NaN, 0, 0.5, -1, 2 ** 31, Infinity]) {
      expect(() => {
        return memoizeSync(maxAge)
      }).toThrow(RangeError)
    }
    for (const maxAge of [NaN, 0, -1, 2 ** 31]) {
      expect(() => {
        return memoizeSync({ maxAge })
      }).toThrow(RangeError)
    }
  })

  it('should take a maxAge or options, and give a decorator', () => {
    type Decorator = (target: object, key: string, descriptor: PropertyDescriptor) => PropertyDescriptor
    expectTypeOf(memoizeSync()).toEqualTypeOf<Decorator>()
    expectTypeOf(memoizeSync('10 min')).toEqualTypeOf<Decorator>()
    expectTypeOf(memoizeSync({ maxAge: 10, instancesShareCache: true })).toEqualTypeOf<Decorator>()
    // Never called: a date is no age
    expectTypeOf(() => {
      // @ts-expect-error a maxAge is a number or a text
      return memoizeSync(new Date())
    }).toBeFunction()
  })
})
