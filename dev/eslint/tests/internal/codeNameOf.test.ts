import { beforeEach } from 'vitest'
import { codeNameOf } from '../../src/internal/codeNameOf'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { parse } from '@typescript-eslint/typescript-estree'
import { vi } from 'vitest'

vi.mock('@typescript-eslint/typescript-estree', { spy: true })

beforeEach(() => {
  vi.clearAllMocks()
})

describe(codeNameOf.name, () => {
  it('should give the name up to the first call, whether it is called, and the other names', () => {
    expect(codeNameOf('a.b')).toEqual({ name: 'a.b', isCalled: false, others: [] })
    expect(codeNameOf('a.b(d.e).c')).toEqual({ name: 'a.b', isCalled: true, others: ['.c', 'd.e'] })
  })

  it('should give none for text that is no code, and for more than one statement', () => {
    expect(codeNameOf('run(')).toBeUndefined()
    expect(codeNameOf('run()); (stop()')).toBeUndefined()
  })

  it('should parse a text once, and none that cannot start with a name', () => {
    codeNameOf('once.only')
    codeNameOf('once.only')
    codeNameOf('yarn dk run')
    expect(parse).toHaveBeenCalledTimes(1)
  })

  it('should throw what the parser throws of its own', () => {
    vi.mocked(parse).mockImplementationOnce(() => {
      throw new RangeError('too deep')
    })
    expect(() => {
      return codeNameOf('too.deep')
    }).toThrow('too deep')
  })

  it('should give a name or none', () => {
    expectTypeOf(codeNameOf).returns.toEqualTypeOf<
      { name: string; isCalled: boolean; others: string[] } | undefined
    >()
  })
})
