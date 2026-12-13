import { describe } from 'vitest'
import { it } from 'vitest'

describe('inboxState', () => {
  it.todo('shown > should narrow the rows by the chip and the words, and never what is counted')
  it.todo(
    'current > should be the top row while the address names no row the list shows, with the address left clean'
  )
  it.todo('moveBy > should stop at the first and the last row, and return false there')
  it.todo('moveByGroup > should go to the first row of the next or the previous group')
  it.todo('moveToNeed > should go to the next row that waits on the owner, round to the top')
  it.todo('nextChip > should go through Everything, Needs you, At work, Pieces and round')
  it.todo('allRows > should keep the selection on the same thing when a row comes in above it')
  it.todo(
    'allRows > should hand the selection to the next row when the selected thing goes, and say what became of it'
  )
  it.todo('allRows > should hand it to the row before when the selected thing was the last')
})

describe('lookedState', () => {
  it.todo('hasNews > should hold for a piece never looked at and for one with news after the last look')
  it.todo('markLooked > should be kept in localStorage through a reload')
  it.todo('the top bar > should show the open pieces with news and the one in view, and no other')
})

describe('InboxList', () => {
  it.todo('InboxList > should draw each group with its count, its note and its empty text, as the frames do')
  it.todo('InboxList > should show Up next only when the order has a line no plan holds')
  it.todo('InboxList > should keep the ages moving with the clock, without a refresh')
  it.todo('InboxChips > should filter as you type after /, keep it on Enter and give the list back on Esc')
  it.todo(
    'InboxPane > should show the selected thing by its kind, read only, and say what became of a thing that went'
  )
  it.todo('NextApp > should put the number waiting in the tab title: (n) Work')
})
