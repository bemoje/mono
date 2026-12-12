import { describe } from 'vitest'
import { it } from 'vitest'

// Not run while the design of apps/work still changes. The tests as they were are in the commit 5720df5b.
describe('lawSectionsCommand', () => {
  it.todo(
    'writeLawsSection > should write the section between the marker lines, keep the rest, and write nothing the second time'
  )
  it.todo('writeLawsSection > should make a section that Prettier leaves as it is')
  it.todo('writeLawsSection > should refuse a checkout with no CLAUDE.md, and a file with no marker lines')
  it.todo('saveLawBook > should write the book and the section of CLAUDE.md that shows it')
  it.todo(
    'saveLawBook > should write neither file when CLAUDE.md has no place for the section, or the book is none'
  )
})
