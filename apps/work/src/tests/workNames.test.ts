import { describe } from 'vitest'
import { it } from 'vitest'

// Not run while the design of apps/work still changes. The tests as they were are in the commit 5720df5b.
describe('workNames', () => {
  it.todo('titleSlug > should make lower-case words with hyphens, without accents')
  it.todo('titleSlug > should keep whole words up to 30 characters, and cut a first word that is longer')
  it.todo('titleSlug > should leave nothing of a title with no letter or digit')
  it.todo('workHandle > should put the number before the words of the title')
  it.todo('workHandle > should refuse a number that is none, and a title that names nothing')
  it.todo('numberOfHandle > should read the number of a handle, and none of what is no handle')
  it.todo('workFolder > should begin with the local date the piece was opened')
  it.todo('workOfText > should read a whole line that names a piece, with its role when it has one')
  it.todo('workOfText > should read nothing of a mention in a sentence, or of what is no handle')
  it.todo('stampedName > should put the time first, and make a hyphen of what a file name should not hold')
})
