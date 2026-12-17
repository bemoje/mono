import { describe } from 'vitest'
import { expect } from 'vitest'
import { getImportDependentsGraphRecursive } from '../getImportDependentsGraphRecursive'
import { it } from 'vitest'

describe(getImportDependentsGraphRecursive.name, () => {
  // c is imported by b, b by a: a.test imports a
  const dependents = new Map([
    ['c.ts', new Set(['b.ts'])],
    ['b.ts', new Set(['a.ts'])],
    ['a.ts', new Set(['a.test.ts'])],
  ])

  it('should give the dependents of each file, directly and through other files', () => {
    expect(getImportDependentsGraphRecursive(dependents)).toEqual(
      new Map([
        ['c.ts', new Set(['b.ts', 'a.ts', 'a.test.ts'])],
        ['b.ts', new Set(['a.ts', 'a.test.ts'])],
        ['a.ts', new Set(['a.test.ts'])],
      ])
    )
  })

  it('should give only the given files that are imported by one', () => {
    expect(getImportDependentsGraphRecursive(dependents, ['b.ts', 'nothing-imports-me.ts'])).toEqual(
      new Map([['b.ts', new Set(['a.ts', 'a.test.ts'])]])
    )
    expect(getImportDependentsGraphRecursive(dependents, [])).toEqual(new Map())
  })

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

  it('should give an empty set for a file whose dependents have none of their own', () => {
    expect(getImportDependentsGraphRecursive(new Map([['a.ts', new Set<string>()]]))).toEqual(
      new Map([['a.ts', new Set()]])
    )
  })
})
