import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { endWholeTreeByDefault } from '../../src/internal/endWholeTreeByDefault'
import { expect } from 'vitest'
import { it } from 'vitest'
import { platform } from '../../src/internal/platform'
import { vi } from 'vitest'

describe(endWholeTreeByDefault.name, () => {
  afterEach(() => {
    return vi.restoreAllMocks()
  })

  it('should end the tree by execa elsewhere when Ctrl+C is the parent only, unless the caller says', () => {
    vi.spyOn(platform, 'isWindows').mockReturnValue(false)
    expect(endWholeTreeByDefault({}, 'parent')).toEqual({ killDescendants: true })
    expect(endWholeTreeByDefault({}, 'both')).toEqual({ killDescendants: false })
    expect(endWholeTreeByDefault({}, 'child')).toEqual({ killDescendants: false })
    expect(endWholeTreeByDefault({ killDescendants: false }, 'parent')).toEqual({ killDescendants: false })
  })

  it('should turn off execa killDescendants and cleanup on Windows, where they are not hidden, unless the caller turned it off', () => {
    vi.spyOn(platform, 'isWindows').mockReturnValue(true)
    expect(endWholeTreeByDefault({}, 'parent')).toEqual({ killDescendants: false, cleanup: false })
    expect(endWholeTreeByDefault({ killDescendants: true, cleanup: true }, 'both')).toEqual({
      killDescendants: false,
      cleanup: false,
    })
    expect(endWholeTreeByDefault({ killDescendants: false }, 'parent')).toEqual({ killDescendants: false })
  })
})
