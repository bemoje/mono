import { and } from '../src/and'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'

describe(and.name, () => {
  it('should be the object a query takes', () => {
    expect(and('a', '!b')).toEqual({ and: ['a', '!b'] })
  })
})
