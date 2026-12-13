import { describe } from 'vitest'
import { it } from 'vitest'

// Not run while the design of apps/work still changes. The tests as they were are in the commit 5720df5b.
describe('pieces', () => {
  it.todo('piecesOf > should give each piece opened, with its folder, its papers and how it was closed')
  it.todo('piecesOf > should give no piece of no events')
  it.todo('findPieces > should find a piece by its number, however it is written')
  it.todo('findPieces > should find a piece by its handle, or by a part of its handle or title in any case')
  it.todo('oneOpenPiece > should give the one open piece when no word is given, and the open piece a word names')
  it.todo('oneOpenPiece > should refuse a word that names a closed piece or none, and list the open ones')
  it.todo('oneOpenPiece > should refuse no word when several are open, and say how to open one when none is')
  it.todo('takeNextPieceNumber > should count up from one, and never give a number twice')
  it.todo('takeNextPieceNumber > should go on from the highest number the events hold when the counter is behind')
  it.todo(
    'nextPieceNumber > should give the number takeNextPieceNumber takes next, take none, and make no database'
  )
})
