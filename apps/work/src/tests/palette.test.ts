import { describe } from 'vitest'
import { it } from 'vitest'

describe('rankItems', () => {
  it.todo(
    'should put an item the query names exactly first: Q21, q21 and 21 for the question, w-12 and 12 for a piece, LAW-4'
  )
  it.todo('should put an item with each word at the start of a word before one with a word only inside')
  it.todo('should put what is open before what is closed within a tier')
  it.todo('should put what is of the piece in view before what is of another, among the open and the closed alike')
  it.todo('should put pieces before questions, laws, events, papers and files when all else is equal')
  it.todo('should keep the order the items came in for a tie')
  it.todo('should drop an item that lacks one of the words')
  it.todo('should offer only the open pieces and open questions for a query with nothing in it')
  it.todo('should take the query as text: a pattern such as ".*" or "(" finds only what holds it')
  it.todo('should find a piece by what its note says: quiet, running')
})

describe('partsOf', () => {
  it.todo('should cut a text into the parts where a word stands and the rest, small or large alike')
  it.todo('should join overlapping words into one part')
  it.todo('should give the text whole when no word is in it, and when its small form is of another length')
  it.todo('should keep markup as text: "<b>" is a part like any other')
})

describe('localItems', () => {
  it.todo('should make a piece, a question, a law and a line of Activity each an item that goes to its place')
  it.todo('should send an open question to the Inbox by its number and an answered one to its line in Activity')
  it.todo('should count a law proposal as a question by its number')
  it.todo('should mark open the pieces not closed, the laws not repealed and the open puts-off, blocks and finds')
})

describe('foundItems', () => {
  it.todo('should go from a line of a paper to the paper in its piece, by its path')
  it.todo('should go from a file to the piece that changed it, and copy its path when none did')
  it.todo('should leave out a hit of a piece the data lacks')
})

describe('doItems', () => {
  it.todo(
    'should offer to record on the piece in view, on none off a piece page, and not at all when it cannot be done'
  )
  it.todo('should offer to open a piece called what was typed, and just to open one with nothing typed')
  it.todo('should say on each that the page is not live when it is not')
})

describe('paletteState', () => {
  it.todo('should not ask the server for a query shorter than two characters, nor on every keystroke')
  it.todo('should give up the older request when a newer one starts, and show its hits under no other query')
  it.todo('should say in a line that the search failed or timed out and keep the results of the page')
  it.todo('should keep no draft of what was typed: the box is empty each time it opens')
  it.todo('should narrow by Tab to the next kind, round to everything, and offer nothing to do while narrowed')
  it.todo('should hand the typed title to the Open a piece form as its draft')
  it.todo('should open the law form once Laws is the place')
})
