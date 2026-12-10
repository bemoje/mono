import { describe } from 'vitest'
import { expect } from 'vitest'
import { getFileTypes } from '../util/getFileTypes'
import { it } from 'vitest'

describe(getFileTypes.name, () => {
  it('should give the built-in types, sorted by name', () => {
    const types = getFileTypes({ types: {} })
    expect(types.ts).toEqual(['*.cts', '*.mts', '*.ts', '*.tsx'])
    expect(Object.keys(types)).toEqual(Object.keys(types).toSorted())
  })

  it('should add a type of the config among them', () => {
    const types = getFileTypes({ types: { mine: ['*.md', 'Makefile'] } })
    expect(types.mine).toEqual(['*.md', 'Makefile'])
    expect(Object.keys(types)).toEqual(Object.keys(types).toSorted())
  })

  it('should take a type of the config in place of the built-in one of its name', () => {
    expect(getFileTypes({ types: { ts: ['only.ts'] } }).ts).toEqual(['only.ts'])
  })

  it('should not have a type that the config gives no globs', () => {
    const types = getFileTypes({ types: { md: [], none: [] } })
    expect(Object.keys(types)).not.toContain('md')
    expect(Object.keys(types)).not.toContain('none')
    expect(types.markdown).toContain('*.md')
  })
})
