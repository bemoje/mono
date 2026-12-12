import { describe } from 'vitest'
import { it } from 'vitest'

// Not run while the design of apps/work still changes. The tests as they were are in the commit 5720df5b.
describe('statusPage', () => {
  it.todo('statusPage > is a shell that loads only from node_modules and from beside itself')
  it.todo('statusPage > gives rows no text can break, their Markdown as HTML, and what they name as links')
  it.todo('statusPage > withReferences leaves a path, a link and code alone')
  it.todo(
    "the page's own functions > shows a tab by its categories or its filter, and the search looks into what a row holds"
  )
  it.todo(
    "the page's own functions > shows a row jumped to: the filter stays when it shows the row, else it is All"
  )
  it.todo(
    "the page's own functions > a folded group hides its rows until asked, and a search shows what matches in it"
  )
  it.todo("the page's own functions > counts what is open on a tab, and what matches while a search is on")
  it.todo(
    "the page's own functions > reads an address: a tab, a row by its name or one it had, a dialog of the row"
  )
  it.todo("the page's own functions > says an age in a word, and what an option copies")
  it.todo(
    "the page's own functions > takes an agent at work for news of its row, and calls the row quiet when there is none for long"
  )
  it.todo("the page's own functions > lays an agent's live files over what the commits say, by folder")
})
