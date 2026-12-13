import { describe } from 'vitest'
import { expect } from 'vitest'
import { piecesNamedBy } from '../pieces/pieces'
import fs from 'node:fs'
import { it } from 'vitest'
import { messageOf } from './helpers/assertions'
import { movePieceFolderToDone } from '../pieces/pieceFolders'
import { requireOneOpenPiece } from '../pieces/pieces'
import path from 'node:path'
import { valuesOf } from './helpers/assertions'
import { locatedPiece } from '../pieces/pieceFolders'
import { piecesOf } from '../pieces/pieces'
import { storedEvent } from './helpers/fixtures'
import { useTempRepo } from './helpers/tempRepo'
import { writeFileIn } from './helpers/tempRepo'

const repo = useTempRepo()
/** When the pieces were opened: on the day their folders are named by, from UTC-10 to UTC+13. */
const OPENED_AT = '2026-12-05T10:00:00Z'
const opened = (number: number, title: string, more: object = {}) => {
  return storedEvent('e', OPENED_AT, { type: 'work-opened', work: `w-${number}-${title}`, title, ...more })
}
const closed = (number: number, title: string) => {
  return storedEvent('e', OPENED_AT, { type: 'work-closed', work: `w-${number}-${title}`, outcome: 'done' })
}
const pieces = piecesOf([opened(1, 'alpha'), opened(12, 'beta-site'), closed(1, 'alpha')])
// The piece is made from an old event, which may have a design that a new one cannot; there is the one piece
const alpha = piecesOf([opened(1, 'alpha', { design: '.work/2026-12-05-w-1-alpha/design.md' })])[0]!
const closedAlpha = { ...alpha, closed: { at: '2026-12-06T10:00:00Z', outcome: 'done' as const } }
const ALPHA_DONE_FOLDER = '.work/.done/2026-12-05-w-1-alpha'

describe(piecesOf.name, () => {
  it('gives each piece opened, with its folder and how it was closed', () => {
    expect(pieces[0]).toMatchObject({
      number: 1,
      folder: '.work/2026-12-05-w-1-alpha',
      closed: { outcome: 'done' },
    })
    expect([pieces[1]?.number, pieces[1]?.closed]).toEqual([12, undefined])
    expect(piecesOf([])).toEqual([])
  })
})

describe(piecesNamedBy.name, () => {
  it('finds a piece by number however written, by handle, or by a part of handle or title', () => {
    for (const word of ['1', 'w-1', '#1', ' W-1 ', 'w-1-alpha', 'alp']) {
      expect(valuesOf(piecesNamedBy(pieces, word), 'number'), word).toEqual([1])
    }
    expect(valuesOf(piecesNamedBy(pieces, 'SITE'), 'number')).toEqual([12])
  })
})

describe(requireOneOpenPiece.name, () => {
  it('gives the one open piece, or throws and lists the open ones', () => {
    expect(requireOneOpenPiece(pieces, undefined).number).toBe(12)
    expect(messageOf(requireOneOpenPiece, pieces, 'alpha')).toContain('are: w-12-beta-site (beta-site)')
    expect(messageOf(requireOneOpenPiece, [], undefined)).toContain('no piece of work is open')
  })
})

describe(locatedPiece.name, () => {
  it('is where the folder was made while the piece is open, and under .done once closed and moved', () => {
    writeFileIn(repo.path, `${alpha.folder}/design.md`, 'd')
    expect(locatedPiece(repo.path, closedAlpha).folder).toBe(alpha.folder)
    movePieceFolderToDone(repo.path, closedAlpha)
    expect(locatedPiece(repo.path, closedAlpha)).toMatchObject({
      folder: ALPHA_DONE_FOLDER,
      design: `${ALPHA_DONE_FOLDER}/design.md`,
    })
    expect(locatedPiece(repo.path, alpha).folder).toBe(alpha.folder)
  })
})

describe(movePieceFolderToDone.name, () => {
  it('gives the way back, refuses a folder there already, and ignores a piece with none', () => {
    expect(messageOf(movePieceFolderToDone, repo.path, closedAlpha)).toBe('')
    writeFileIn(repo.path, `${alpha.folder}/a.md`, 'a')
    const back = movePieceFolderToDone(repo.path, closedAlpha)
    expect(fs.existsSync(path.join(repo.path, alpha.folder))).toBe(false)
    back()
    expect(fs.existsSync(path.join(repo.path, alpha.folder, 'a.md'))).toBe(true)
    fs.mkdirSync(path.join(repo.path, ALPHA_DONE_FOLDER), { recursive: true })
    expect(messageOf(movePieceFolderToDone, repo.path, closedAlpha)).toContain('is there already')
  })
})
