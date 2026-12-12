import { appendEvents } from '../events/eventStore'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { findPieces } from '../pieces/pieces'
import { it } from 'vitest'
import { oneOpenPiece } from '../pieces/pieces'
import { piecesOf } from '../pieces/pieces'
import { takeNextPieceNumber } from '../pieces/pieces'
import { useTempDir } from './helpers/useTempDir'
import { workEvent } from './helpers/workEvent'
import { workFolder } from '../pieces/workNames'

const AT = '2026-12-12T10:00:00.000Z'
const LATER = '2026-12-13T10:00:00.000Z'

const EVENTS = [
  workEvent(1, AT, { type: 'work-opened', work: 'w-1-laws', title: 'Laws' }),
  workEvent(2, AT, {
    type: 'work-opened',
    work: 'w-2-the-page',
    title: 'The page',
    design: 'docs/specs/page-design.md',
    plan: 'docs/specs/page-plan.md',
    tasks: [2, 3],
  }),
  workEvent(3, AT, { type: 'note', work: 'w-1-laws', text: 'a fact' }),
  workEvent(4, LATER, { type: 'work-closed', work: 'w-1-laws', outcome: 'given-up' }),
  // Not a handle: no piece
  workEvent(5, AT, { type: 'work-opened', work: 'the-odd-one', title: 'Odd' }),
]

describe(piecesOf.name, () => {
  it('should give each piece opened, with its folder, its papers and how it was closed', () => {
    expect(piecesOf(EVENTS)).toEqual([
      {
        handle: 'w-1-laws',
        number: 1,
        title: 'Laws',
        openedAt: AT,
        folder: workFolder(AT, 'w-1-laws'),
        closed: { at: LATER, outcome: 'given-up' },
      },
      {
        handle: 'w-2-the-page',
        number: 2,
        title: 'The page',
        openedAt: AT,
        folder: workFolder(AT, 'w-2-the-page'),
        design: 'docs/specs/page-design.md',
        plan: 'docs/specs/page-plan.md',
        tasks: [2, 3],
      },
    ])
  })

  it('should give no piece of no events', () => {
    expect(piecesOf([])).toEqual([])
  })
})

describe(findPieces.name, () => {
  const pieces = piecesOf(EVENTS)
  const handles = (word: string) => {
    return findPieces(pieces, word).map((piece) => {
      return piece.handle
    })
  }

  it('should find a piece by its number, however it is written', () => {
    expect(handles('2')).toEqual(['w-2-the-page'])
    expect(handles('w-2')).toEqual(['w-2-the-page'])
    expect(handles('#2')).toEqual(['w-2-the-page'])
    expect(handles('9')).toEqual([])
  })

  it('should find a piece by its handle, or by a part of its handle or title in any case', () => {
    expect(handles('w-1-laws')).toEqual(['w-1-laws'])
    expect(handles('PAGE')).toEqual(['w-2-the-page'])
    expect(handles('w-')).toEqual(['w-1-laws', 'w-2-the-page'])
    expect(handles('absent')).toEqual([])
  })
})

describe(oneOpenPiece.name, () => {
  const pieces = piecesOf(EVENTS)

  it('should give the one open piece when no word is given, and the open piece a word names', () => {
    expect(oneOpenPiece(pieces, undefined).handle).toBe('w-2-the-page')
    expect(oneOpenPiece(pieces, 'page').handle).toBe('w-2-the-page')
  })

  it('should refuse a word that names a closed piece or none, and list the open ones', () => {
    expect(() => {
      return oneOpenPiece(pieces, '1')
    }).toThrow(/"1" names 0 of them, and the open pieces of work are: w-2-the-page \(The page\)/)
  })

  it('should refuse no word when several are open, and say how to open one when none is', () => {
    const two = piecesOf([...EVENTS, workEvent(6, AT, { type: 'work-opened', work: 'w-3-more', title: 'More' })])
    expect(() => {
      return oneOpenPiece(two, undefined)
    }).toThrow(/no --work is given, and the open pieces of work are: w-2-the-page \(The page\), w-3-more \(More\)/)
    expect(() => {
      return oneOpenPiece([], undefined)
    }).toThrow(/no piece of work is open: yarn work open/)
  })
})

describe(takeNextPieceNumber.name, () => {
  const main = useTempDir()

  it('should count up from one, and never give a number twice', () => {
    expect(takeNextPieceNumber(main.path)).toBe(1)
    expect(takeNextPieceNumber(main.path)).toBe(2)
  })

  it('should go on from the highest number the events hold when the counter is behind', () => {
    appendEvents(main.path, [{ type: 'work-opened', by: 'lead', work: 'w-7-laws', title: 'Laws' }])
    expect(takeNextPieceNumber(main.path)).toBe(8)
    expect(takeNextPieceNumber(main.path)).toBe(9)
  })
})
