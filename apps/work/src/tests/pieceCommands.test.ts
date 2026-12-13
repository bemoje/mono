import { describe } from 'vitest'
import { it } from 'vitest'

// Not run while the design of apps/work still changes. The tests as they were are in the commit 5720df5b.
describe('pieceCommands', () => {
  it.todo(
    'the commands of a piece of work > openWork > should give each piece the next number, and record what it was opened with'
  )
  it.todo(
    'the commands of a piece of work > openWork > should take no number for a title that names nothing, or for tasks that are no numbers'
  )
  it.todo(
    'the commands of a piece of work > closeWork > should close the one open piece, or the one a word names, with how it ended'
  )
  it.todo(
    'the commands of a piece of work > closeWork > should throw SettledAlready with its work-closed for a piece closed before'
  )
  it.todo(
    'the commands of a piece of work > foundPieces > should give the open pieces with no word, and those a word names, closed ones too'
  )
  it.todo(
    'the commands of a piece of work > pieceLines > should print every name of a piece: its folder, its papers, the lines a commit and a brief name it by'
  )
  it.todo(
    "the commands of a piece of work > newPaperPath > should give a path in the piece's folder, its name stamped with the time, the folder made and not the file"
  )
  it.todo('the commands of a piece of work > newPaperPath > should ask which piece when several are open')
})
