import { describe } from 'vitest'
import { expect } from 'vitest'
import { getUnusedExportsWorkspaces } from '../repo/exports/getUnusedExportsWorkspaces'
import { it } from 'vitest'

describe(getUnusedExportsWorkspaces.name, () => {
  it('should give every lib, app and dev workspace but the playground', () => {
    const workspaces = getUnusedExportsWorkspaces()
    const names = workspaces.map(({ name }) => {
      return name
    })
    expect(names).toEqual(expect.arrayContaining(['@bemoje/array', '@bemoje/work', '@bemoje/devkit']))
    expect(names).not.toContain('@bemoje/playground')
    expect(
      workspaces.every(({ kind }) => {
        return kind !== undefined
      })
    ).toBe(true)
  })
})
