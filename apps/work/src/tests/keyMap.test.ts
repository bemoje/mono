import { describe } from 'vitest'
import { it } from 'vitest'

describe('keyMap', () => {
  it.todo(
    'KEY_ROWS > should hold every key of the frame The keys, with its scope, its action and the words of the frame'
  )
  it.todo(
    'KEY_ROWS > should be refused when a key that is not Ctrl Enter sends, or reaches an action Ctrl Enter sends'
  )
  it.todo('KEY_ROWS > should be refused when one scope binds a key twice')
  it.todo('KEY_ROWS > should be refused when a key of the overlay or a form is drawn by no row of the sheet')
  it.todo(
    'chordOf > should count Ctrl, Alt and Meta exactly, Shift only by the case of a letter, and AltGr as none'
  )
  it.todo('labelsOf > should draw a row as the frame does: Ctrl K, g i as two keys, 1 to 9')
})

describe('useKeys', () => {
  it.todo(
    'useKeys > should give a press to the first scope with a handler: form, answering, needsYou, piece, list, everywhere'
  )
  it.todo('useKeys > should give a press only to the overlay while one is open')
  it.todo(
    'useKeys > should act in a field only on keys marked for it: Ctrl Enter, Esc, and the keys of the palette'
  )
  it.todo('useKeys > should do nothing while an IME composes')
  it.todo('useKeys > should act on a repeat only for a key that moves, never for one that sends')
  it.todo('useKeys > should leave Enter and Space on a button or a link to it')
  it.todo(
    'useKeys > should prevent the default only for a key that acted, or that the console claims outside a field'
  )
  it.todo(
    'useKeys > should end a g sequence after 1 s, and give the second key of a pair that is none to its own key'
  )
  it.todo('useKeys > should keep Ctrl K from the browser in a field too, where it types nothing')
  it.todo('useKeys > should give the press to the next scope when a handler returns false')
  it.todo('useKeys > should do nothing for a key with no handler where it is pressed')
})

describe('placeState', () => {
  it.todo('placeState > should read the place and the selection from the address, and write them back')
  it.todo('placeState > should land on the Inbox with no error from an address that names nothing the site holds')
  it.todo('placeState > should select only a name the data of the site holds in the place')
  it.todo('placeState > should push a new place and replace a new selection, so back goes to the place before')
  it.todo(
    'reset > should clear the filters and the selection, close the form and go to the Inbox, and keep the drafts'
  )
  it.todo('drafts > should be kept in sessionStorage through a reload')
})

describe('KeysSheet', () => {
  it.todo('KeysSheet > should draw every row of the table in the groups of the frame')
  it.todo('KeysSheet > should close on Esc and on ?, and give the focus back to where it was')
})
