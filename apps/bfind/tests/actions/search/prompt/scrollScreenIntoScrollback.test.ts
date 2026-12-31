import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { scrollScreenIntoScrollback } from '../../../../src/actions/search/prompt/scrollScreenIntoScrollback'
import { vi } from 'vitest'

describe(scrollScreenIntoScrollback.name, () => {
  it('should write a newline a row, then move the cursor home, and erase nothing', () => {
    const write = vi.fn()
    scrollScreenIntoScrollback({ isTTY: true, rows: 4, write })
    expect(write.mock.calls).toEqual([['\n\n\n\n\x1b[H']])
  })

  it('should write nothing to what is no terminal, or tells of no rows', () => {
    const write = vi.fn()
    scrollScreenIntoScrollback({ rows: 4, write })
    scrollScreenIntoScrollback({ isTTY: true, write })
    scrollScreenIntoScrollback({ isTTY: true, rows: 0, write })
    expect(write).not.toHaveBeenCalled()
  })
})
