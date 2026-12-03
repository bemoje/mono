import { afterEach } from 'vitest'
import { describe } from 'vitest'
import endWholeTreeByDefault from './endWholeTreeByDefault'
import { expect } from 'vitest'
import { it } from 'vitest'
import platform from './platform'
import { vi } from 'vitest'

describe(endWholeTreeByDefault.name, () => {
  afterEach(() => vi.restoreAllMocks())

  it('should end the tree by execa elsewhere, except for a child that owns the terminal, unless the caller says', () => {
    vi.spyOn(platform, 'isWindows').mockReturnValue(false)
    expect(endWholeTreeByDefault({})).toEqual({ killDescendants: true })
    expect(endWholeTreeByDefault({ stdin: 'inherit' })).toEqual({ stdin: 'inherit', killDescendants: false })
    expect(endWholeTreeByDefault({ stdio: 'inherit' }).killDescendants).toBe(false)
    expect(endWholeTreeByDefault({ stdio: ['inherit', 'pipe', 'pipe'] }).killDescendants).toBe(false)
    expect(endWholeTreeByDefault({ stdio: ['ignore', 'inherit', 'inherit'] }).killDescendants).toBe(true)
    expect(endWholeTreeByDefault({ killDescendants: false }).killDescendants).toBe(false)
  })

  it('should leave killDescendants as given on Windows, and turn off execa cleanup', () => {
    vi.spyOn(platform, 'isWindows').mockReturnValue(true)
    expect(endWholeTreeByDefault({})).toEqual({ cleanup: false })
    expect(endWholeTreeByDefault({ cleanup: true, killDescendants: true })).toEqual({
      cleanup: false,
      killDescendants: true,
    })
  })
})
