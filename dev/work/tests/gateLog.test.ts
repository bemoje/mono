import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { followGateLogs } from '../src/commands/gateLog'
import fs from 'node:fs'
import { gateLogAfter } from '../src/server/gateLogReading'
import { it } from 'vitest'
import { newestGateLog } from '../src/commands/gateLog'
import { readBytes } from '../src/commands/gateLog'
import { sizeOf } from '../src/commands/gateLog'
import path from 'node:path'
import type { SiteGateLog } from '../src/server/siteFacts'
import { useTempRepo } from './helpers/tempRepo'
import { vi } from 'vitest'
import { writeFileIn } from './helpers/tempRepo'

const repo = useTempRepo()
const LOG = '.work/2026-12-13-t-1-fix/gate-task.log'

function foundAfter(point?: string): Extract<SiteGateLog, { isFound: true }> {
  const found = gateLogAfter(repo.path, point)
  if (!found.isFound) {
    throw new Error('no gate log found')
  }
  return found
}

function appendToLog(bytes: string | Buffer, file = LOG): void {
  fs.appendFileSync(path.join(repo.path, file), bytes)
}

describe('gateLogAfter', () => {
  it('says there is no gate log, then starts over at a log written anew, shorter or not, and at a newer log', () => {
    expect(gateLogAfter(repo.path, undefined)).toEqual({ isFound: false })
    writeFileIn(repo.path, LOG, 'old run, first\nold run, second\n')
    const first = foundAfter()
    writeFileIn(repo.path, LOG, 'new run\n')
    expect(foundAfter(first.point)).toMatchObject({ text: 'new run\n', isAnew: true })
    const second = foundAfter()
    writeFileIn(repo.path, LOG, 'a new run that is longer than the old\n')
    expect(foundAfter(second.point)).toMatchObject({
      text: 'a new run that is longer than the old\n',
      isAnew: true,
    })
    const third = foundAfter()
    const other = '.work/2026-12-14-w-2-site/gate-lead.log'
    writeFileIn(repo.path, other, 'lead\n')
    fs.utimesSync(path.join(repo.path, other), new Date(), new Date(Date.now() + 5000))
    expect(foundAfter(third.point)).toMatchObject({
      handle: 'w-2-site',
      role: 'lead',
      text: 'lead\n',
      isAnew: true,
    })
  })

  it('follows a log whose directory moved to .done, and waits for the rest of a character or a code cut by a read', () => {
    writeFileIn(repo.path, LOG, 'a\u001B[3')
    const cut = foundAfter()
    expect(cut.text).toBe('a')
    appendToLog('1mred\u001B[0m ')
    const whole = foundAfter(cut.point)
    expect(whole.text).toBe('red ')
    appendToLog(Buffer.from('é').subarray(0, 1))
    const half = foundAfter(whole.point)
    expect(half.text).toBe('')
    appendToLog(Buffer.from('é').subarray(1))
    const moved = '.work/.done/2026-12-13-t-1-fix/gate-task.log'
    fs.mkdirSync(path.dirname(path.join(repo.path, moved)), { recursive: true })
    fs.renameSync(path.join(repo.path, LOG), path.join(repo.path, moved))
    expect(foundAfter(half.point)).toMatchObject({ text: 'é', isAnew: false, handle: 't-1-fix' })
  })

  it('does not look into the repo of .work', () => {
    writeFileIn(repo.path, '.work/.git/gate-task.log', 'of git\n')
    expect(gateLogAfter(repo.path, undefined)).toEqual({ isFound: false })
  })
})

// An error of the file system, as a call throws it
function fileError(code: string): Error {
  return Object.assign(new Error(code), { code, syscall: 'open' })
}

describe(followGateLogs.name, () => {
  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('says once that the log cannot be read, goes on, and prints it whole when it can', () => {
    writeFileIn(repo.path, LOG, 'held\n')
    vi.useFakeTimers()
    const said = vi.spyOn(console, 'error').mockImplementation(() => {})
    const open = vi.spyOn(fs, 'openSync').mockImplementation(() => {
      throw fileError('EBUSY')
    })
    const write = vi.fn()
    followGateLogs(repo.path, write)
    vi.advanceTimersByTime(1000)
    expect(said.mock.calls).toEqual([['error: EBUSY']])
    expect(write).not.toHaveBeenCalled()
    open.mockRestore()
    vi.advanceTimersByTime(1000)
    expect(write.mock.calls).toEqual([[`--- ${LOG}\nheld\n`]])
  })
})

describe('a read of a gate log', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('gives none for a file that is not there, and throws any other error', () => {
    const file = path.join(repo.path, LOG)
    expect([sizeOf(file), readBytes(file, 0, 1)]).toEqual([undefined, undefined])
    vi.spyOn(fs, 'statSync').mockImplementation(() => {
      throw fileError('EPERM')
    })
    vi.spyOn(fs, 'openSync').mockImplementation(() => {
      throw fileError('EACCES')
    })
    expect(() => {
      return sizeOf(file)
    }).toThrow('EPERM')
    expect(() => {
      return readBytes(file, 0, 1)
    }).toThrow('EACCES')
  })
})

describe(newestGateLog.name, () => {
  // Makes the read of `directory` fail as `before` leaves it, after its parent listed it
  function beforeReadOf(directory: string, before: (dirpath: string) => void): void {
    const readdir = fs.readdirSync
    vi.spyOn(fs, 'readdirSync').mockImplementation(((dirpath: string, options: object) => {
      if (dirpath === path.join(repo.path, directory)) {
        before(dirpath)
      }
      return readdir(dirpath, options)
    }) as never)
  }

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('gives the log of the others when a directory is gone by the time it is read', () => {
    writeFileIn(repo.path, LOG, 'stays\n')
    writeFileIn(repo.path, '.work/.done/2026-12-14-w-2-site/gate-lead.log', 'goes\n')
    beforeReadOf('.work/.done/2026-12-14-w-2-site', (dirpath) => {
      fs.rmSync(dirpath, { recursive: true })
    })
    expect(newestGateLog(repo.path)).toBe(path.join(repo.path, LOG))
  })

  it('throws what is not a directory being gone', () => {
    writeFileIn(repo.path, LOG, 'held\n')
    beforeReadOf(path.dirname(LOG), () => {
      throw Object.assign(new Error('not allowed'), { code: 'EPERM', syscall: 'scandir' })
    })
    expect(() => {
      return newestGateLog(repo.path)
    }).toThrow('not allowed')
  })
})
