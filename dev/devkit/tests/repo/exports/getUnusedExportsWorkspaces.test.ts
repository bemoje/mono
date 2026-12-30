import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { getUnusedExportsWorkspaces } from '../../../src/repo/exports/getUnusedExportsWorkspaces'
import { it } from 'vitest'

describe(getUnusedExportsWorkspaces.name, () => {
  it('should give every lib, app and dev workspace but the playground', () => {
    const workspaces = getUnusedExportsWorkspaces()
    expectTypeOf(workspaces).items.toHaveProperty('kind')
    const names = workspaces.map(({ name }) => {
      return name
    })
    expect(names).toEqual(expect.arrayContaining(['@bemoje/string', '@bemoje/work', '@bemoje/devkit']))
    expect(names).not.toContain('@bemoje/playground')
    expect(
      workspaces.every(({ kind }) => {
        return kind !== undefined
      })
    ).toBe(true)
  })
})
