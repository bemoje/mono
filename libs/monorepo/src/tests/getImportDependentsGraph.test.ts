import { describe } from 'vitest'
import { expect } from 'vitest'
import { getImportDependentsGraph } from '../getImportDependentsGraph'
import { it } from 'vitest'

describe(getImportDependentsGraph.name, () => {
  it('should give the files that import each file directly', () => {
    const imports = new Map([
      ['a.ts', ['b.ts', 'c.ts']],
      ['b.ts', ['c.ts']],
      ['c.ts', []],
    ])
    expect(getImportDependentsGraph(imports)).toEqual(
      new Map([
        ['b.ts', new Set(['a.ts'])],
        ['c.ts', new Set(['a.ts', 'b.ts'])],
      ])
    )
  })

  it('should give no entry for a file that nothing imports', () => {
    const dependents = getImportDependentsGraph(new Map([['a.ts', ['b.ts']]]))
    expect(dependents.has('a.ts')).toBe(false)
    expect(getImportDependentsGraph(new Map())).toEqual(new Map())
  })

  it('should give a file once for an import that is listed twice', () => {
    expect(getImportDependentsGraph(new Map([['a.ts', ['b.ts', 'b.ts']]])).get('b.ts')).toEqual(new Set(['a.ts']))
  })
})
