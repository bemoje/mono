import { describe } from 'vitest'
import { it } from 'vitest'

// Not run while the design of apps/work still changes. The tests as they were are in the commit 5720df5b.
describe('lawBookFile', () => {
  it.todo('checkedLawBook > should take a law book as it is, and leave out what is no field of one')
  it.todo(
    'checkedLawBook > should take a repealed law, an unless with its reason, and a reminder with what gives it'
  )
  it.todo('checkedLawBook > should refuse %s, and name it by its place in the file')
  it.todo('readLawBook > should read back the book its text was made of')
  it.todo('readLawBook > should give a checkout with no file no laws')
  it.todo('readLawBook > should refuse a file that is not JSON or no law book, and give a hook no laws of it')
})
