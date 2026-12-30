import type { RecordingContext } from '../src/commands/recordingContext'
import { LAW_BOOK } from './helpers/fixtures'
import { backUpDatabase } from '../src/database/backUpDatabase'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'node:fs'
import { gitSaying } from './helpers/fixtures'
import { it } from 'vitest'
import { makePaperDirectoryAndPath } from '../src/commands/workCommands'
import { moveDirectoryToDone } from '../src/works/workDirectories'
import { newEvent } from './helpers/fixtures'
import { openTask } from '../src/commands/taskCommands'
import { OPEN_HOW } from './helpers/fixtures'
import { openWork } from '../src/commands/openCommand'
import path from 'node:path'
import { readEvents } from '../src/database/eventsTable'
import { refreshStatus } from '../src/status/statusFile'
import { saveLawBook } from '../src/laws/saveLawBook'
import { useTempRepo } from './helpers/tempRepo'
import { worksOf } from '../src/works/works'
import { writeEvents } from './helpers/tempRepo'
import { writeFileIn } from './helpers/tempRepo'
import { writeNewSpec } from '../src/commands/workCommands'

const OPENED_AT = '2026-12-12T10:00:00Z'
const WORK_DIRECTORY = '.work/2026-12-12-w-1-site'
const SPEC = [
  '# site',
  '### Subtask 1: A (build, opus)',
  '### Subtask 2: B (review, opus)',
  '### Subtask 3: C (gate: yarn prepush)',
].join('\n')

const temp = useTempRepo()
let mainCheckout: string
let outside: string

beforeEach(() => {
  mainCheckout = path.join(temp.path, 'checkout')
  outside = path.join(temp.path, 'outside')
  fs.mkdirSync(mainCheckout)
  fs.mkdirSync(outside)
})

/** Makes `name` of the main checkout a link to the directory outside it: a junction on Windows. */
const linkOut = (name: string) => {
  const link = path.join(mainCheckout, name)
  fs.mkdirSync(path.dirname(link), { recursive: true })
  fs.symlinkSync(outside, link, 'junction')
}
const context = (): RecordingContext => {
  return { mainCheckout, events: readEvents(mainCheckout), by: 'lead' }
}
const openSite = () => {
  // there is one: the event opens it
  return worksOf(
    writeEvents(mainCheckout, OPENED_AT, newEvent('work-opened', { work: 'w-1-site', title: 'site' }))
  )[0]!
}
const refusalOf = (link: string) => {
  return expect.objectContaining({ message: expect.stringContaining(`checkout/${link} is a link`) })
}

describe('a link that leads out of the main checkout', () => {
  it.each(['.work', '.work/work.db', '.work/work.db-wal', '.work/work.db-shm', '.work/work.db-journal'])(
    'should stop the database from being opened when it is %s',
    (link) => {
      linkOut(link)
      expect(() => {
        return writeEvents(mainCheckout, OPENED_AT, newEvent('note', { text: 'a' }))
      }).toThrow(refusalOf(link))
      expect(fs.readdirSync(outside)).toEqual([])
    }
  )

  it.each(['.work/work.backup.db', '.work/work.backup.db.tmp'])('should stop a backup through %s', (link) => {
    openSite()
    linkOut(link)
    expect(() => {
      return backUpDatabase(mainCheckout)
    }).toThrow(refusalOf(link))
    expect(fs.lstatSync(path.join(mainCheckout, link)).isSymbolicLink()).toBe(true)
  })

  it('should stop the status file from being put in its place', () => {
    linkOut('.work/status.md')
    expect(() => {
      return refreshStatus(mainCheckout, gitSaying())
    }).toThrow(refusalOf('.work/status.md'))
    expect(fs.readdirSync(path.join(mainCheckout, '.work'))).not.toContainEqual(expect.stringMatching(/\.tmp$/))
  })

  it('should stop a new spec, and the move of one, which stays where it is with no work opened', async () => {
    linkOut('.work/specs')
    expect(() => {
      return writeNewSpec(mainCheckout, 'site')
    }).toThrow(refusalOf('.work/specs'))
    fs.writeFileSync(path.join(outside, 'site.md'), SPEC)
    const spec = path.join(mainCheckout, '.work/specs/site.md')
    await expect(openWork(context(), { spec }, OPEN_HOW)).rejects.toThrow(refusalOf('.work/specs'))
    expect(fs.readdirSync(outside)).toEqual(['site.md'])
    expect(readEvents(mainCheckout)).toEqual([])
  })

  it('should stop a spec outside the main checkout from being moved', async () => {
    const spec = path.join(outside, 'site.md')
    fs.writeFileSync(spec, SPEC)
    await expect(openWork(context(), { spec }, OPEN_HOW)).rejects.toThrow('is not inside')
    expect(fs.existsSync(spec)).toBe(true)
  })

  it('should stop the directory of a work from being used, and moved when it closes', () => {
    const work = openSite()
    linkOut(WORK_DIRECTORY)
    expect(() => {
      return makePaperDirectoryAndPath(context(), { name: 'notes.md' })
    }).toThrow(refusalOf(WORK_DIRECTORY))
    expect(() => {
      return moveDirectoryToDone(mainCheckout, work)
    }).toThrow(refusalOf(WORK_DIRECTORY))
  })

  it('should stop a directory from being moved among the closed ones', () => {
    const work = openSite()
    writeFileIn(mainCheckout, `${WORK_DIRECTORY}/a.md`, 'a')
    linkOut('.work/.done')
    expect(() => {
      return moveDirectoryToDone(mainCheckout, work)
    }).toThrow(refusalOf('.work/.done'))
    expect(fs.existsSync(path.join(mainCheckout, WORK_DIRECTORY, 'a.md'))).toBe(true)
  })

  it('should stop both files of the laws when it is one of them', async () => {
    linkOut('.claude/laws.md')
    await expect(saveLawBook(mainCheckout, LAW_BOOK)).rejects.toEqual(refusalOf('.claude/laws.md'))
    expect(fs.readdirSync(path.join(mainCheckout, '.claude'))).toEqual(['laws.md'])
  })

  it('should not be asked of the main checkout itself, which may be behind one', () => {
    fs.symlinkSync(mainCheckout, path.join(temp.path, 'alias'), 'junction')
    mainCheckout = path.join(temp.path, 'alias')
    expect(openTask(context(), { title: 'fix' }).directory).toContain('t-1-fix')
  })
})
