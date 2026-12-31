import { LAW_BOOK } from './helpers/fixtures'
import { PAPER_MAX_BYTES } from '../src/works/paperJudging'
import type { ReportDesk } from '../src/reports/reportDesk'
import type { RunDevkit } from '../src/reports/runDevkit'
import type { RunGit } from '../src/git/runGit'
import { answerApiRequest } from '../src/server/apiRoutes'
import type { SiteGateLog } from '../src/server/siteFacts'
import type { SiteGates } from '../src/server/siteFacts'
import { saveGateEnd } from '../src/database/gateRunsTable'
import { saveGateStartAndPrune } from '../src/database/gateRunsTable'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { gitSaying } from './helpers/fixtures'
import fs from 'node:fs'
import { it } from 'vitest'
import { newEvent } from './helpers/fixtures'
import os from 'node:os'
import { valuesOf } from './helpers/assertions'
import { vi } from 'vitest'
import { readEvents } from '../src/database/eventsTable'
import path from 'node:path'
import { reportDeskOf } from '../src/reports/reportDesk'
import { saveLawBook } from '../src/laws/saveLawBook'
import { useTempRepo } from './helpers/tempRepo'
import { writeEvents } from './helpers/tempRepo'
import { writeFileIn } from './helpers/tempRepo'

const repo = useTempRepo()
const NOW_MS = Date.parse('2026-12-13T12:00:00Z')
const WORK_DIRECTORY = '.work/2026-12-13-w-1-site'
const PLAN = `${WORK_DIRECTORY}/1-plan.md`
/** When the work was opened: on the day its directory is named by, from UTC-10 to UTC+13. */
const OPENED_AT = '2026-12-13T10:00:00Z'
const HIDDEN_FILES = ['.git/config', `${WORK_DIRECTORY}/.env.made-up`, '.work/made-up.md']

/** Requests to the API, as the server hands them over, with `run` for git: a GET's fields are its query. */
function apiWith(run: RunGit, reports?: ReportDesk) {
  return async (method: 'GET' | 'POST', path: string, fields: Record<string, unknown> = {}) => {
    // The cast holds because the tests give a GET's fields as texts only
    const query = new URLSearchParams(method === 'GET' ? (fields as Record<string, string>) : {})
    const request = { method, path, query, body: method === 'POST' ? fields : undefined }
    return await answerApiRequest(request, repo.path, { run, now: NOW_MS, ...(reports ? { reports } : {}) })
  }
}
const api = apiWith(gitSaying())
const questionEvent = newEvent('awaiting-owner', { question: 'Build it?', options: ['a'], pick: 'a' })

describe('GET endpoints', () => {
  const setup = async () => {
    await saveLawBook(repo.path, LAW_BOOK)
    writeEvents(repo.path, OPENED_AT, questionEvent, newEvent('work-opened', { work: 'w-1-site', title: 'site' }))
    writeFileIn(repo.path, PLAN, '# A\nSee Q1 and <script>x</script>\nneedle here\n')
    writeFileIn(repo.path, `${WORK_DIRECTORY}/big.txt`, 'x'.repeat(PAPER_MAX_BYTES + 1))
    writeFileIn(repo.path, `${WORK_DIRECTORY}/bin.dat`, 'a\0b')
  }

  it('/api/site gives the open questions, the works with their papers named, never a text or a path of the machine', async () => {
    await setup()
    const { status, body } = await api('GET', '/api/site')
    // The cast holds because /api/site answers this shape
    const site = body as {
      open: { questions: unknown[] }
      works: { papers: { name: string }[] }[]
      laws: unknown[]
    }
    expect([status, site.open.questions.length, site.laws.length]).toEqual([200, 1, 2])
    expect(valuesOf(site.works[0]?.papers ?? [], 'name')).toContain('1-plan.md')
    const said = JSON.stringify(body)
    expect([said.includes('needle'), said.includes(repo.path.replaceAll('\\', '\\\\'))]).toEqual([false, false])
  })

  it('/api/paper gives a paper as text and HTML, and refuses a path no work lists alike, a large one, a binary one', async () => {
    await setup()
    const { body } = await api('GET', '/api/paper', { path: PLAN })
    // The cast holds because /api/paper answers this shape
    const paper = body as { text: string; html: string }
    expect(paper.text).toContain('needle')
    expect(paper.html).toContain('data-ref="Q1"')
    expect(paper.html).toContain('&lt;script&gt;')
    writeFileIn(repo.path, '.env', 'SECRET=1')
    const errorOf = async (file: string) => {
      // The cast holds because /api/paper answers a refusal as { error }
      return ((await api('GET', '/api/paper', { path: file })).body as { error: string }).error
    }
    const hidden = ['.env', '../x', 'C:\\Windows\\win.ini', '.work/work.db', '.git/config', 'a/../.env', 'a\0b']
    for (const file of hidden) {
      expect(await errorOf(file), file).toBe('no paper of a work or task of this week has this path')
    }
    expect(await errorOf(`${WORK_DIRECTORY}/big.txt`)).toContain('larger than 256 KB')
    expect(await errorOf(`${WORK_DIRECTORY}/bin.dat`)).toContain('is not text')
    writeFileIn(repo.path, `${WORK_DIRECTORY}/exact.txt`, 'x'.repeat(PAPER_MAX_BYTES))
    expect((await api('GET', '/api/paper', { path: `${WORK_DIRECTORY}/exact.txt` })).status).toBe(200)
  })

  const writeHiddenFiles = () => {
    for (const file of HIDDEN_FILES) {
      writeFileIn(repo.path, file, 'MADE_UP=secret')
    }
  }

  it('/api/site names no path hidden for safety, but lists a paper too large or not text', async () => {
    await setup()
    writeHiddenFiles()
    const site = JSON.stringify((await api('GET', '/api/site')).body)
    expect(
      HIDDEN_FILES.filter((file) => {
        return site.includes(file)
      })
    ).toEqual([])
    expect(
      ['big.txt', 'bin.dat'].filter((name) => {
        return site.includes(`"name":"${name}"`)
      })
    ).toHaveLength(2)
  })

  it('/api/paper answers a path hidden for safety as one no work lists', async () => {
    await setup()
    writeHiddenFiles()
    for (const file of [HIDDEN_FILES[0], HIDDEN_FILES[1]]) {
      const refused = await api('GET', '/api/paper', { path: file })
      expect(refused, file).toEqual({
        status: 400,
        body: { error: 'no paper of a work or task of this week has this path' },
      })
    }
  })

  it('/api/find finds nothing in a file hidden for safety', async () => {
    await setup()
    writeHiddenFiles()
    expect((await api('GET', '/api/find', { q: 'made_up' })).body).toMatchObject({ hits: [] })
  })

  it("/api/paper serves a task's gate log, and refuses a gate log in a directory that is no task's", async () => {
    writeEvents(repo.path, OPENED_AT, newEvent('task-opened', { task: 't-1-fix', title: 'fix' }))
    const log = '.work/2026-12-13-t-1-fix/gate-lead.log'
    writeFileIn(repo.path, log, 'prepush passed\n')
    writeFileIn(repo.path, '.work/2026-12-13-other/gate-lead.log', 'prepush passed\n')
    expect((await api('GET', '/api/paper', { path: log })).body).toMatchObject({ text: 'prepush passed\n' })
    expect(await api('GET', '/api/paper', { path: '.work/2026-12-13-other/gate-lead.log' })).toEqual({
      status: 400,
      body: { error: 'no paper of a work or task of this week has this path' },
    })
  })
})

describe('GET /api/gate-log', () => {
  const STARTED_AT = '2026-12-13T11:59:00Z'
  const LOG = `.work/gates/${Date.parse(STARTED_AT)}-precommit.log`
  const logOf = async (fields: Record<string, unknown> = {}) => {
    const request = { method: 'GET', path: '/api/gate-log', body: undefined } as const
    const query = new URLSearchParams(fields as Record<string, string>)
    const how = {
      run: gitSaying(),
      now: NOW_MS,
      isAlive: () => {
        return true
      },
    }
    const { body } = await answerApiRequest({ ...request, query }, repo.path, how)
    // The cast holds because the route answers a found log in these tests
    return body as Extract<SiteGateLog, { isFound: true }>
  }

  it('gives the new text of the log of the gate that runs after the point it gave, and opens no path a request names', async () => {
    const start = { gate: 'precommit', checkout: repo.path, pid: 11, startedAt: STARTED_AT } as const
    saveGateStartAndPrune(repo.path, start, () => {
      return true
    })
    writeFileIn(repo.path, LOG, 'one\n')
    writeFileIn(repo.path, '.env', 'SECRET=1')
    const first = await logOf()
    expect(first).toMatchObject({ gate: 'precommit', isRunning: true, text: 'one\n', isAnew: true })
    fs.appendFileSync(path.join(repo.path, LOG), 'two\n')
    expect(await logOf({ point: first.point })).toMatchObject({ text: 'two\n', isAnew: false })
    const forged = { log: '.env', offset: 3 }
    const named = [
      { path: '.env' },
      { file: '../.env', log: '.env' },
      { point: Buffer.from(JSON.stringify(forged)).toString('base64url') },
    ]
    for (const fields of named) {
      expect(await logOf(fields), JSON.stringify(fields)).toMatchObject({ path: LOG, isAnew: true })
    }
    expect(await api('GET', '/api/gate-log', { point: 'not a point' })).toEqual({
      status: 400,
      body: { error: 'point is not one this server gave' },
    })
  })
})

describe('GET /api/site of the gates', () => {
  const RUNNING_PID = 11
  const isAlive = (pid: number) => {
    return pid === RUNNING_PID
  }
  const gatesOf = async () => {
    const request = { method: 'GET', path: '/api/site', query: new URLSearchParams(), body: undefined } as const
    const { body } = await answerApiRequest(request, repo.path, { run: gitSaying(), now: NOW_MS, isAlive })
    // The cast holds because /api/site answers this shape
    return (body as { gates: SiteGates }).gates
  }
  const saveStart = (pid: number, startedAt: string, checkout = repo.path) => {
    const start = { gate: 'precommit', checkout, pid, startedAt } as const
    return saveGateStartAndPrune(repo.path, start, () => {
      return true
    })
  }

  it('should give no gate running and none ended with no database', async () => {
    expect(await gatesOf()).toEqual({ running: [] })
    expect(fs.existsSync(path.join(repo.path, '.work'))).toBe(false)
  })

  it('should give the gates running and the newest ended, by the runs of the database and whether each process is alive', async () => {
    saveStart(RUNNING_PID, '2026-12-13T11:00:00Z')
    saveStart(12, '2026-12-13T11:30:00Z')
    saveStart(13, '2026-12-13T11:40:00Z')
    saveGateEnd(repo.path, 3, { endedAt: '2026-12-13T11:50:00Z', exitCode: 1 })
    const gates = await gatesOf()
    expect(valuesOf(gates.running, 'startedAt')).toEqual(['2026-12-13T11:00:00Z'])
    expect(gates.ended).toMatchObject({ outcome: 'failed', exitCode: 1, endedAt: '2026-12-13T11:50:00Z' })
  })

  it('should give a checkout from the main checkout, never its absolute path', async () => {
    saveStart(RUNNING_PID, '2026-12-13T11:00:00Z', path.join(repo.path, '.claude', 'worktrees', 'w-1'))
    const gates = await gatesOf()
    expect(valuesOf(gates.running, 'checkout')).toEqual(['.claude/worktrees/w-1'])
    expect(JSON.stringify(gates).includes(repo.path.replaceAll('\\', '\\\\'))).toBe(false)
  })
})

describe('POST endpoints', () => {
  const post = async (path: string, fields: Record<string, unknown>) => {
    return (await api('POST', path, fields)).status
  }

  it('/api/answer settles a question as the owner, a second answer is 409 with who settled it, a number none has 400', async () => {
    writeEvents(repo.path, OPENED_AT, questionEvent)
    expect(await post('/api/answer', { question: 'Q1', answer: 'build' })).toBe(200)
    expect(readEvents(repo.path).at(-1)).toMatchObject({ type: 'settled', by: 'owner', answer: 'build' })
    const again = await api('POST', '/api/answer', { question: 'Q1', answer: 'x' })
    expect(again).toMatchObject({ status: 409, body: { settled: { by: 'owner', answer: 'build' } } })
    expect(await post('/api/answer', { question: 'Q9', answer: 'x' })).toBe(400)
  })

  it('/api/events records as the owner whatever by it says, refuses a type of no site, and settles a thing once', async () => {
    await post('/api/events', { type: 'note', text: 'hi', by: 'lead', q: 4 })
    expect(readEvents(repo.path).at(-1)).toMatchObject({ type: 'note', by: 'owner' })
    expect(await post('/api/events', { type: 'session-started', how: 'x' })).toBe(400)
    const wrongField = await api('POST', '/api/events', { type: 'note', text: 'hi', colour: 'red' })
    expect(wrongField).toMatchObject({
      status: 400,
      body: { error: expect.stringContaining('note: colour is not a field') },
    })
    const [put] = writeEvents(repo.path, OPENED_AT, newEvent('deferred', { what: 'w', until: 'u' }))
    // there is one: writeEvents gives each event it writes
    const settle = { type: 'settled', event: put!.id, how: 'done' }
    expect([await post('/api/events', settle), await post('/api/events', settle)]).toEqual([200, 409])
  })
})

describe('POST /api/work/close', () => {
  it('should refuse as done a work whose branch is there, as the command does, and record nothing', async () => {
    writeEvents(repo.path, OPENED_AT, newEvent('work-opened', { work: 'w-1-site', title: 'site' }))
    const withBranch: RunGit = (args, cwd) => {
      return args[0] === 'for-each-ref' ? 'refs/heads/w-1-site\n' : gitSaying()(args, cwd)
    }
    const answer = await apiWith(withBranch)('POST', '/api/work/close', { work: 'w-1', outcome: 'done' })
    expect(answer).toMatchObject({
      status: 400,
      body: { error: expect.stringContaining('yarn work land w-1-site lands it and closes it') },
    })
    expect(readEvents(repo.path)).toHaveLength(1)
  })
})

describe('POST /api/hold and /api/start', () => {
  const openTask = () => {
    writeEvents(repo.path, OPENED_AT, newEvent('task-opened', { task: 't-1-fix', title: 'fix' }))
  }
  const refusalOf = async (path: string, fields: Record<string, unknown>) => {
    const { status, body } = await api('POST', path, fields)
    // The cast holds because a refusal answers { error }
    return [status, (body as { error?: string }).error]
  }

  it('should hold an open task as the owner, and take one asking to start it, which ends no hold', async () => {
    openTask()
    expect((await api('POST', '/api/hold', { item: 't-1-fix', until: 'the release' })).status).toBe(200)
    expect(readEvents(repo.path).at(-1)).toMatchObject({ type: 'held', by: 'owner', task: 't-1-fix' })
    expect((await api('POST', '/api/start', { item: 't-1-fix' })).status).toBe(200)
    expect(readEvents(repo.path).at(-1)).toMatchObject({ type: 'start-asked', by: 'owner', task: 't-1-fix' })
    expect(await refusalOf('/api/start', { item: 't-1-fix' })).toEqual([400, expect.stringContaining('before')])
    const { body } = await api('GET', '/api/site')
    expect(body).toMatchObject({ tasks: [{ group: 'backlog', hold: { until: 'the release' } }] })
  })

  it('should take an asking to start a queued item once, and refuse to hold it', async () => {
    writeEvents(repo.path, OPENED_AT, newEvent('queued', { queued: 'b-1-x', title: 'x', start: '/work x' }))
    expect((await api('POST', '/api/start', { item: 'b-1-x' })).status).toBe(200)
    expect(await refusalOf('/api/start', { item: 'b-1-x' })).toEqual([400, expect.stringContaining('before')])
    expect((await refusalOf('/api/hold', { item: 'b-1-x', until: 'x' }))[0]).toBe(400)
  })

  it('should refuse an item by anything but its whole handle, one not held or not open, and a hold with no until', async () => {
    openTask()
    const unknown = expect.stringContaining('is the handle of nothing that is open or queued')
    for (const item of ['t-1', 'fix', 't-9-gone', '1', '../x', 'w-1-site']) {
      expect(await refusalOf('/api/hold', { item, until: 'x' }), item).toEqual([400, unknown])
      expect(await refusalOf('/api/start', { item }), item).toEqual([400, unknown])
    }
    expect(await refusalOf('/api/start', { item: 't-1-fix' })).toEqual([400, 't-1-fix is not on hold'])
    expect(await refusalOf('/api/hold', { item: 't-1-fix' })).toEqual([400, 'until is missing'])
    writeEvents(repo.path, OPENED_AT, newEvent('task-closed', { task: 't-1-fix', outcome: 'done' }))
    expect(await refusalOf('/api/hold', { item: 't-1-fix', until: 'x' })).toEqual([400, unknown])
    expect(await refusalOf('/api/start', { item: 't-1-fix' })).toEqual([400, unknown])
  })
})

describe('report endpoints', () => {
  const NO_REPORT = ['nope', 'constructor', '__proto__', '--help', '../tags', 'tags/../../x', 'tags\0']

  /** The API with the reports of the temporary repo, whose devkit is a mock. */
  const reportApi = () => {
    const runDevkit = vi.fn<RunDevkit>().mockResolvedValue({ isFailed: false, stdout: '[]', stderr: '' })
    const findState = () => {
      return { tree: 't', commit: 'c', ignored: 'i' }
    }
    const reports = reportDeskOf(repo.path, { run: gitSaying(), runDevkit, findState })
    const call = apiWith(gitSaying(), reports)
    const ask = (name: string, input: string) => {
      return call('GET', '/api/reports/ask', { name, input })
    }
    return { call, ask, runDevkit }
  }

  it('should refuse a report name that is none of the known ones', async () => {
    const { call, ask, runDevkit } = reportApi()
    const refused = { status: 400, body: { error: expect.stringContaining('there is no such report') } }
    for (const name of NO_REPORT) {
      expect(await call('GET', '/api/report', { name }), name).toEqual(refused)
      expect(await ask(name, 'x'), name).toEqual(refused)
      expect(await call('POST', '/api/reports/look', { opened: true, shown: name }), name).toEqual(refused)
      expect(await call('POST', '/api/reports/make', { names: ['tags', name] }), name).toEqual(refused)
    }
    expect(runDevkit).not.toHaveBeenCalled()
  })

  it('should refuse a file that is not inside the repo', async () => {
    const { ask, runDevkit } = reportApi()
    const outside = fs.mkdtempSync(path.join(os.tmpdir(), 'work-outside-'))
    writeFileIn(outside, 'secret.txt', 'x')
    writeFileIn(repo.path, 'src/a.ts', '')
    // A junction needs no rights on Windows, and is a plain link elsewhere
    fs.symlinkSync(outside, path.join(repo.path, 'out'), 'junction')
    fs.symlinkSync(path.join(outside, 'gone'), path.join(repo.path, 'gone'), 'junction')
    const secret = path.join(outside, 'secret.txt')
    const upToSecret = path.relative(repo.path, secret)
    const files = [
      ...[secret, upToSecret, `src/../${upToSecret}`, `./${secret}`, 'out/secret.txt', 'gone', 'gone/a.ts'],
      ...[path.join(repo.path, 'src/a.ts'), '/etc/passwd', 'C:x', 'file:///etc/passwd'],
      ...['\\\\server\\share\\a.ts', '\\\\?\\C:\\a.ts', '..', '.', 'src', 'src/none.ts', 'src/a.ts\0', '--help'],
    ]
    try {
      for (const file of files) {
        expect(await ask('file-deps', file), file).toEqual({
          status: 400,
          body: { error: expect.stringMatching(/is not a (file inside the repo|path from the root)/) },
        })
      }
      expect(runDevkit).not.toHaveBeenCalled()
      expect((await ask('tests-of', 'src/a.ts')).status).toBe(200)
      expect(runDevkit.mock.calls[0]?.[0]).toEqual(['report', 'tests-of', '--json', '--', 'src/a.ts'])
    } finally {
      fs.rmSync(outside, { recursive: true, force: true })
    }
  })

  it('should refuse a tag query that cannot be read', async () => {
    const { ask, runDevkit } = reportApi()
    for (const query of ['!', '+', 'ts !', 'ts++lib', 'ts \u0001', '   ', 'x'.repeat(1001)]) {
      expect(await ask('files', query), query).toEqual({
        status: 400,
        body: { error: expect.stringMatching(/the tag query cannot be read|^input is|the input is/) },
      })
    }
    expect(runDevkit).not.toHaveBeenCalled()
    // What reads as tag names is handed on after `--`, one a word: none is an option
    await ask('files', '--help -- $(calc) %PATH%')
    const words = ['--help', '--', '$(calc)', '%PATH%']
    expect(runDevkit.mock.calls[0]?.[0]).toEqual(['report', 'files', '--json', '--', ...words])
  })
})
