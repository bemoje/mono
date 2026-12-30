import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { memoizeAsync } from '../src/memoizeAsync'
import { vi } from 'vitest'

describe(memoizeAsync.name, () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('should memoized the function on the target object', async () => {
    let wasCalled = false

    class A {
      constructor(readonly name: string) {}

      @memoizeAsync()
      async value() {
        wasCalled = true
        return this.name
      }
    }

    const a1 = new A('1')
    const a2 = new A('2')

    expect(wasCalled).toBe(false)
    expect(await a1.value()).toBe('1')
    expect(wasCalled).toBe(true)
    expect(await a2.value()).toBe('2')

    // eslint-disable-next-line require-atomic-updates
    wasCalled = false
    expect(wasCalled).toBe(false)
    expect(await a1.value()).toBe('1')
    expect(wasCalled).toBe(false)
  })

  it('should ignore this when memoized with instancesShareCache=true', async () => {
    class A {
      constructor(readonly name: string) {}

      @memoizeAsync({ instancesShareCache: true })
      async value() {
        return this.name
      }
    }

    const a1 = new A('1')
    const a2 = new A('2')

    expect(await a1.value()).toBe('1')
    expect(await a2.value()).toBe('1')
  })

  it('should throw an error if "value" is not a function', () => {
    const target = {}
    const key = 'prop'
    const descriptor = {}

    expect(() => {
      memoizeAsync()(target, key, descriptor)
    }).toThrow('"value" not a function')
  })

  it('should throw an error if descriptor is undefined', () => {
    expect(() => {
      memoizeAsync()({}, 'prop', undefined as any)
    }).toThrow('descriptor is undefined')
  })

  it('should accept a numeric maxAge', async () => {
    let c = 0
    class A {
      @memoizeAsync(60000)
      async value() {
        return ++c
      }
    }
    const a = new A()
    expect(await a.value()).toBe(1)
    expect(await a.value()).toBe(1)
  })

  it('should accept a string maxAge', async () => {
    let c = 0
    class A {
      @memoizeAsync('1h')
      async value() {
        return ++c
      }
    }
    const a = new A()
    expect(await a.value()).toBe(1)
    expect(await a.value()).toBe(1)
  })

  it('should call again once the value is of the maxAge, also when it is one of the options', async () => {
    vi.useFakeTimers()
    let calls = 0
    class A {
      @memoizeAsync('50ms')
      async byText() {
        return ++calls
      }

      @memoizeAsync({ maxAge: 50 })
      async byOption() {
        return ++calls
      }
    }
    const a = new A()
    expect([await a.byText(), await a.byOption()]).toEqual([1, 2])
    await vi.advanceTimersByTimeAsync(49)
    expect([await a.byText(), await a.byOption()]).toEqual([1, 2])
    await vi.advanceTimersByTimeAsync(1)
    expect([await a.byText(), await a.byOption()]).toEqual([3, 4])
  })

  it('should keep a value when the maxAge is left out of the options or undefined', async () => {
    vi.useFakeTimers()
    let calls = 0
    class A {
      @memoizeAsync({})
      async leftOut() {
        return ++calls
      }

      @memoizeAsync({ maxAge: undefined })
      async notDefined() {
        return ++calls
      }
    }
    const a = new A()
    expect([await a.leftOut(), await a.notDefined()]).toEqual([1, 2])
    await vi.advanceTimersByTimeAsync(2 ** 31)
    expect([await a.leftOut(), await a.notDefined()]).toEqual([1, 2])
  })

  it('should throw for a maxAge that is no time or that no timer can wait, also as one of the options', () => {
    for (const maxAge of ['nonsense', '', '10', '-5 min', '30 days', NaN, 0, 0.5, -1, 2 ** 31, Infinity]) {
      expect(() => {
        return memoizeAsync(maxAge)
      }).toThrow(RangeError)
    }
    for (const maxAge of [NaN, 0, -1, 2 ** 31]) {
      expect(() => {
        return memoizeAsync({ maxAge })
      }).toThrow(RangeError)
    }
  })

  it('should take a maxAge or options, and give a decorator', () => {
    type Decorator = (target: object, key: string, descriptor: PropertyDescriptor) => PropertyDescriptor
    expectTypeOf(memoizeAsync()).toEqualTypeOf<Decorator>()
    expectTypeOf(memoizeAsync('10 min')).toEqualTypeOf<Decorator>()
    expectTypeOf(memoizeAsync({ maxAge: 10, instancesShareCache: true })).toEqualTypeOf<Decorator>()
    // Never called: a date is no age
    expectTypeOf(() => {
      // @ts-expect-error a maxAge is a number or a text
      return memoizeAsync(new Date())
    }).toBeFunction()
  })

  it('should memoize functions with parameters', async () => {
    const functionInvocations: Map<string, number> = new Map()

    class A {
      constructor(readonly name: string) {}

      @memoizeAsync({ maxAge: 1000 * 60 * 60 })
      async value(param: string) {
        const count = functionInvocations.get(param) || 0
        functionInvocations.set(param, count + 1)
        return this.name + param
      }
    }

    const a1 = new A('1')

    expect(await a1.value('a')).toBe('1a')
    expect(await a1.value('a')).toBe('1a')
    expect(await a1.value('b')).toBe('1b')

    expect(functionInvocations.get('a')).toBe(1)
    expect(functionInvocations.get('b')).toBe(1)
  })

  it('should memoize functions with object parameters', async () => {
    const functionInvocations: Map<string, number> = new Map()

    class A {
      constructor(readonly name: string) {}

      @memoizeAsync({ maxAge: 1000 * 60 * 60, normalizer: JSON.stringify })
      async value(param: { foo: string }) {
        const count = functionInvocations.get(param.foo) || 0
        functionInvocations.set(param.foo, count + 1)
        return this.name + param.foo
      }
    }

    const a1 = new A('1')

    expect(await a1.value({ foo: 'a' })).toBe('1a')
    expect(await a1.value({ foo: 'a' })).toBe('1a')
    expect(await a1.value({ foo: 'b' })).toBe('1b')

    expect(functionInvocations.get('a')).toBe(1)
    expect(functionInvocations.get('b')).toBe(1)
  })
})
