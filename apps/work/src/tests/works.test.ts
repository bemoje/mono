import { describe } from 'vitest'
import { expect } from 'vitest'
import { namedBy } from '../works/workOrTask'
import fs from 'node:fs'
import { it } from 'vitest'
import { messageOf } from './helpers/assertions'
import { moveFolderToDone } from '../works/workFolders'
import { requireOneOpenWork } from '../works/works'
import path from 'node:path'
import { valuesOf } from './helpers/assertions'
import { locatedWork } from '../works/workFolders'
import { worksOf } from '../works/works'
import { storedEvent } from './helpers/fixtures'
import { useTempRepo } from './helpers/tempRepo'
import { writeFileIn } from './helpers/tempRepo'

const repo = useTempRepo()
/** When the works were opened: on the day their folders are named by, from UTC-10 to UTC+13. */
const OPENED_AT = '2026-12-05T10:00:00Z'
const opened = (number: number, title: string, more: object = {}) => {
  return storedEvent('e', OPENED_AT, { type: 'work-opened', work: `w-${number}-${title}`, title, ...more })
}
const closed = (number: number, title: string) => {
  return storedEvent('e', OPENED_AT, { type: 'work-closed', work: `w-${number}-${title}`, outcome: 'done' })
}
const works = worksOf([opened(1, 'alpha'), opened(12, 'beta-site'), closed(1, 'alpha')])
// The work is made from an old event, which may have a design that a new one cannot; there is the one work
const alpha = worksOf([opened(1, 'alpha', { design: '.work/2026-12-05-w-1-alpha/design.md' })])[0]!
const closedAlpha = { ...alpha, closed: { at: '2026-12-06T10:00:00Z', outcome: 'done' as const } }
const ALPHA_DONE_FOLDER = '.work/.done/2026-12-05-w-1-alpha'

describe(worksOf.name, () => {
  it('gives each work opened, with its folder and how it was closed', () => {
    expect(works[0]).toMatchObject({
      number: 1,
      folder: '.work/2026-12-05-w-1-alpha',
      closed: { outcome: 'done' },
    })
    expect([works[1]?.number, works[1]?.closed]).toEqual([12, undefined])
    expect(worksOf([])).toEqual([])
  })
})

describe(namedBy.name, () => {
  it('finds a work by number however written, by handle, or by a part of handle or title', () => {
    for (const word of ['1', 'w-1', '#1', ' W-1 ', 'w-1-alpha', 'alp']) {
      expect(valuesOf(namedBy(works, word), 'number'), word).toEqual([1])
    }
    expect(valuesOf(namedBy(works, 'SITE'), 'number')).toEqual([12])
  })

  it.todo('should name a task by t-N, and never a task by a bare number')
})

describe(requireOneOpenWork.name, () => {
  it('gives the one open work, or throws and lists the open ones', () => {
    expect(requireOneOpenWork(works, undefined).number).toBe(12)
    expect(messageOf(requireOneOpenWork, works, 'alpha')).toContain('are: w-12-beta-site (beta-site)')
    expect(messageOf(requireOneOpenWork, [], undefined)).toContain('no work is open')
  })
})

describe(locatedWork.name, () => {
  it('is where the folder was made while the work is open, and under .done once closed and moved', () => {
    writeFileIn(repo.path, `${alpha.folder}/design.md`, 'd')
    expect(locatedWork(repo.path, closedAlpha).folder).toBe(alpha.folder)
    moveFolderToDone(repo.path, closedAlpha)
    expect(locatedWork(repo.path, closedAlpha)).toMatchObject({
      folder: ALPHA_DONE_FOLDER,
      design: `${ALPHA_DONE_FOLDER}/design.md`,
    })
    expect(locatedWork(repo.path, alpha).folder).toBe(alpha.folder)
  })
})

describe(moveFolderToDone.name, () => {
  it('gives the way back, refuses a folder there already, and ignores a work with none', () => {
    expect(messageOf(moveFolderToDone, repo.path, closedAlpha)).toBe('')
    writeFileIn(repo.path, `${alpha.folder}/a.md`, 'a')
    const back = moveFolderToDone(repo.path, closedAlpha)
    expect(fs.existsSync(path.join(repo.path, alpha.folder))).toBe(false)
    back()
    expect(fs.existsSync(path.join(repo.path, alpha.folder, 'a.md'))).toBe(true)
    fs.mkdirSync(path.join(repo.path, ALPHA_DONE_FOLDER), { recursive: true })
    expect(messageOf(moveFolderToDone, repo.path, closedAlpha)).toContain('is there already')
  })
})
