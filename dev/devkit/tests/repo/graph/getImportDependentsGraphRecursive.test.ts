import { describe } from 'vitest'
import { expect } from 'vitest'
import { getImportDependentsGraphRecursive } from '../../../src/repo/graph/getImportDependentsGraphRecursive'
import { it } from 'vitest'

describe(getImportDependentsGraphRecursive.name, () => {
  it('should end on a circular import, with the file itself among its dependents', () => {
    const circular = new Map([
      ['a.ts', new Set(['b.ts'])],
      ['b.ts', new Set(['a.ts'])],
    ])
    expect(getImportDependentsGraphRecursive(circular)).toEqual(
      new Map([
        ['a.ts', new Set(['b.ts', 'a.ts'])],
        ['b.ts', new Set(['a.ts', 'b.ts'])],
      ])
    )
  })
})
