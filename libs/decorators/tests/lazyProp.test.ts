import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { lazyProp } from '../src/lazyProp'
import { vi } from 'vitest'

describe(lazyProp.name, () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  describe('without a maxAge', () => {
    it('should call a getter and a method once', () => {
      let calls = 0
      class A {
        @lazyProp
        get value() {
          return ++calls
        }

        @lazyProp
        method() {
          return ++calls
        }
      }
      const a = new A()
      expect([a.value, a.value]).toEqual([1, 1])
      expect([a.method(), a.method()]).toEqual([2, 2])
    })

    it('should keep a value for each instance', () => {
      class A {
        constructor(readonly name: string) {}

        @lazyProp
        get upper() {
          return { text: this.name.toUpperCase() }
        }
      }
      const a = new A('a')
      const b = new A('b')
      expect([a.upper.text, b.upper.text]).toEqual(['A', 'B'])
      expect(a.upper).toBe(a.upper)
    })

    it('should memoize a static getter, for each class', () => {
      let calls = 0
      class A {
        @lazyProp
        static get value() {
          return ++calls
        }
      }
      expect([A.value, A.value]).toEqual([1, 1])
    })

    it('should keep a value that is undefined, and call again after a getter that threw', () => {
      let calls = 0
      class A {
        @lazyProp
        get nothing(): undefined {
          calls++
          return undefined
        }

        @lazyProp
        get failsFirst() {
          calls++
          if (calls === 2) {
            throw new Error('not yet')
          }
          return calls
        }
      }
      const a = new A()
      expect([a.nothing, a.nothing, calls]).toEqual([undefined, undefined, 1])
      expect(() => {
        return a.failsFirst
      }).toThrow('not yet')
      expect([a.failsFirst, a.failsFirst]).toEqual([3, 3])
    })

    it('should keep the setter of an accessor', () => {
      class A {
        stored = 1

        @lazyProp
        get value() {
          return this.stored
        }
        set value(value: number) {
          this.stored = value
        }
      }
      const a = new A()
      a.value = 5
      expect(a.value).toBe(5)
    })
  })

  describe('with a maxAge', () => {
    it('should call a getter again once the value is of that age, given as a number or a text', () => {
      let calls = 0
      class A {
        @lazyProp(50)
        get byNumber() {
          return ++calls
        }

        @lazyProp('50ms')
        get byText() {
          return ++calls
        }
      }
      const a = new A()
      expect([a.byNumber, a.byText]).toEqual([1, 2])
      vi.advanceTimersByTime(49)
      expect([a.byNumber, a.byText]).toEqual([1, 2])
      vi.advanceTimersByTime(1)
      expect([a.byNumber, a.byText]).toEqual([3, 4])
    })

    it('should also renew a value that is read more often than its maxAge', () => {
      let calls = 0
      class A {
        @lazyProp(60)
        get value() {
          return ++calls
        }
      }
      const a = new A()
      const values = Array.from({ length: 7 }, () => {
        const { value } = a
        vi.advanceTimersByTime(20)
        return value
      })
      expect(values).toEqual([1, 1, 1, 2, 2, 2, 3])
    })

    it('should call a method again too, for each set of arguments', () => {
      let calls = 0
      class A {
        @lazyProp(60)
        add(n: number) {
          return ++calls + n
        }
      }
      const a = new A()
      expect([a.add(10), a.add(10), a.add(20)]).toEqual([11, 11, 22])
      vi.advanceTimersByTime(60)
      expect(a.add(10)).toBe(13)
    })

    it('should keep a value for each instance', () => {
      class A {
        constructor(readonly name: string) {}

        @lazyProp(1000)
        get upper() {
          return this.name.toUpperCase()
        }
      }
      expect([new A('a').upper, new A('b').upper]).toEqual(['A', 'B'])
    })

    it('should not share a value between two members with the same decorator', () => {
      const lazy = lazyProp(1000)
      class A {
        @lazy
        get one() {
          return 1
        }

        @lazy
        get two() {
          return 2
        }
      }
      const a = new A()
      expect([a.one, a.two]).toEqual([1, 2])
    })

    it('should take the shortest and the longest that a timer can wait', () => {
      let calls = 0
      const longest = 2 ** 31 - 1
      class A {
        @lazyProp(1)
        get short() {
          return ++calls
        }

        @lazyProp(longest)
        get long() {
          return ++calls
        }
      }
      const a = new A()
      expect([a.short, a.long]).toEqual([1, 2])
      vi.advanceTimersByTime(1)
      expect([a.short, a.long]).toEqual([3, 2])
      vi.advanceTimersByTime(longest)
      expect(a.long).toBe(4)
    })

    it('should throw for a maxAge it cannot honour', () => {
      const ages = [
        '30 days',
        2 ** 31,
        Infinity,
        'nonsense',
        '',
        '10',
        '-5 min',
        ' - 5 min',
        '\u22125 min',
        NaN,
        0,
        0.5,
        -1,
      ]
      for (const maxAge of ages) {
        expect(() => {
          return lazyProp(maxAge)
        }).toThrow(new RangeError(expectedMessage(maxAge)))
      }
    })

    const expectedMessage = (maxAge: number | string) => {
      return `maxAge has to be from 1 ms to 2147483647 ms (24.8 days), a number or a text such as '10 min', not '${maxAge}'.`
    }
  })

  it('should throw for a member that is neither a getter nor a method', () => {
    expect(() => {
      return lazyProp({}, 'prop', {})
    }).toThrow('neither "get" nor "value" are functions')
    expect(() => {
      return lazyProp(10)({}, 'prop', { value: 1 })
    }).toThrow(TypeError)
  })

  it('should be a decorator, or give one for a maxAge', () => {
    type Decorator = (target: object, key: string, descriptor: PropertyDescriptor) => PropertyDescriptor
    expectTypeOf(lazyProp).toExtend<Decorator>()
    expectTypeOf(lazyProp(1)).toEqualTypeOf<Decorator>()
    expectTypeOf(lazyProp('10 min')).toEqualTypeOf<Decorator>()
    // Never called: a date is no age
    expectTypeOf(() => {
      // @ts-expect-error a maxAge is a number or a text
      return lazyProp(new Date())
    }).toBeFunction()
  })
})
