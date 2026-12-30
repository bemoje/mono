import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { or } from '../src/or'

describe(or.name, () => {
  it('should be the object a query takes', () => {
    expect(or('a', '!b', { and: ['c'] })).toEqual({ or: ['a', '!b', { and: ['c'] }] })
  })
})
