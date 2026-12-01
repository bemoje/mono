import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { workspacePatternsOf } from './workspacePatternsOf'

describe(workspacePatternsOf.name, () => {
  it('should return the list of patterns', () => {
    expect(workspacePatternsOf({ workspaces: ['libs/*', 'apps/*', '.'] })).toEqual(['libs/*', 'apps/*', '.'])
  })

  it('should return the packages of the object form', () => {
    expect(workspacePatternsOf({ workspaces: { packages: ['packages/*'], nohoist: ['**/react'] } })).toEqual([
      'packages/*',
    ])
  })

  it('should return no patterns when there are none', () => {
    expect(workspacePatternsOf({})).toEqual([])
    expect(workspacePatternsOf({ workspaces: [] })).toEqual([])
    expect(workspacePatternsOf({ workspaces: {} })).toEqual([])
    expect(workspacePatternsOf({ workspaces: 'libs/*' })).toEqual([])
    expect(workspacePatternsOf(null)).toEqual([])
    expect(workspacePatternsOf(undefined)).toEqual([])
  })

  it('should leave out what is not a pattern', () => {
    expect(workspacePatternsOf({ workspaces: ['', 'libs/*', 1, null] })).toEqual(['libs/*'])
  })
})
