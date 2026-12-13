import { describe } from 'vitest'
import { it } from 'vitest'

describe('recordForm', () => {
  it.todo('kindsOf > should name the kinds of the table in its order, each with the key 1 to 6 that chooses it')
  it.todo('kindsOf > should show a type added to the table under its own name')
  it.todo('fieldsOf > should give the fields of a kind as the table has them, with the words of the frame')
  it.todo('fieldsOf > should show a field added to a type under its own name')
  it.todo('startOf > should start a field with values at its first value, and the order with the lines of Up next')
  it.todo('isComplete > should hold only when every required field has a text that is not blank')
  it.todo('eventBody > should send the type, the fields that hold something and the piece by its handle')
  it.todo('eventBody > should send the lines of a list as a list, and a number as a number')
  it.todo('eventBody > should send no by and no q: who wrote it is the server to say')
})

describe('recordState', () => {
  it.todo('recordOn > should be the piece in view when it is open, none off a piece page, nothing when closed')
  it.todo('openRecord > should not open on a closed piece, nor while a write is under way')
  it.todo('typeInto > should keep what is typed as a draft of the piece and the kind, never of another piece')
  it.todo('typeInto > should keep no draft for a text that is what the field starts with')
  it.todo('submit > should send one write, close the form and drop the words when the server wrote it')
  it.todo('submit > should keep the form open with every word and the refusal when the write failed')
  it.todo('closeRecord > should keep the draft and drop the refusal')
  it.todo('discardRecord > should drop the drafts of every kind of this piece')
  it.todo('recordOn > should end the form when the owner goes to another piece or the piece is closed')
})

describe('RecordPane', () => {
  it.todo('RecordPane > should choose the kind with 1 to 6 only while no field has the focus')
  it.todo('RecordPane > should send only on Ctrl Enter, and lock the fields while it is under way')
  it.todo('RecordPane > should show whose call as chips from the values of the field')
})

describe('OpenPiece', () => {
  it.todo('OpenPiece > should open the piece by its title on Ctrl Enter, and say the next number is not kept')
  it.todo('OpenPiece > should keep the title on Esc and after a refusal, and drop it on Cancel')
  it.todo('ConsoleDialog > should open modal, make the page behind inert and give the focus back on close')
})

describe('PieceClose', () => {
  it.todo('PieceClose > should write through writeState: Sending in the status bar, a failure counted there')
})
