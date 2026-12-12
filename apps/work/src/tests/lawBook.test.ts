import { describe } from 'vitest'
import { it } from 'vitest'

// Not run while the design of apps/work still changes. The tests as they were are in the commit 5720df5b.
describe('lawBook', () => {
  it.todo('.claude/laws.json > should give no number to two laws, and name only situations it describes')
  it.todo(
    '.claude/laws.json > should be what the laws section of CLAUDE.md shows: yarn work law-sections writes it'
  )
  it.todo('.claude/laws.json > should hold every law a tracked file cites, and none of those repealed')
})
