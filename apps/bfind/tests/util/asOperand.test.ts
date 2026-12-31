import { asOperand } from '../../src/util/asOperand'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'

describe(asOperand.name, () => {
  it('should put ./ before a path that starts with a dash, and leave any other as it is', () => {
    expect(asOperand('-a/b.ts')).toBe('./-a/b.ts')
    expect(asOperand('a-b.ts')).toBe('a-b.ts')
    expect(asOperand('C:/a.ts')).toBe('C:/a.ts')
  })
})
