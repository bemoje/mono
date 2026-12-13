import { LAW_BOOK } from './helpers/workRepo'
import { PAPER_MAX_BYTES } from '../pieces/paperJudging'
import { answerApiRequest } from '../server/apiRoutes'
import { apiRefusal } from '../server/guard'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'node:fs'
import { gitSaying } from './helpers/workRepo'
import { it } from 'vitest'
import { saveAgentText } from '../database/agentTextsTable'
import { eventOf } from './helpers/workRepo'
import { localHosts } from '../server/guard'
import path from 'node:path'
import { valuesOf } from './helpers/workRepo'
import { readEvents } from '../database/eventsTable'
import { readLawBook } from '../laws/lawBookFile'
import { saveLawBook } from '../laws/saveLawBook'
import { sharedChangeWatch } from '../server/changeWatcher'
import { useTempRepo } from './helpers/workRepo'
import { vi } from 'vitest'
import { withDatabase } from '../database/database'
import { writeEvents } from './helpers/workRepo'
import { writeFile } from './helpers/workRepo'
import { saveAgentActivityAndPrune } from '../database/liveTable'

const repo = useTempRepo()
const NOW_MS = Date.parse('2026-12-13T12:00:00Z')
const PIECE_FOLDER = '.work/2026-12-13-w-1-site'
const PLAN = `${PIECE_FOLDER}/1-plan.md`

/** One request to the API, as the server hands it over: a GET's fields are its query. */
async function api(method: 'GET' | 'POST', path: string, fields: Record<string, unknown> = {}) {
  // The cast holds because the tests give a GET's fields as texts only
  const query = new URLSearchParams(method === 'GET' ? (fields as Record<string, string>) : {})
  const request = { method, path, query, body: method === 'POST' ? fields : undefined }
  return await answerApiRequest(request, repo.path, { run: gitSaying(), now: NOW_MS })
}
const ask = eventOf('awaiting-owner', { question: 'Build it?', options: ['a'] })

describe('GET endpoints', () => {
  const setup = async () => {
    await saveLawBook(repo.path, LAW_BOOK)
    writeEvents(repo.path, '2026-12-13T08:00:00', ask, eventOf('work-opened', { work: 'w-1-site', title: 'site' }))
    writeFile(repo.path, PLAN, '### Task 1: A\nSee Q1 and <script>x</script>\nneedle here\n')
    writeFile(repo.path, `${PIECE_FOLDER}/big.txt`, 'x'.repeat(PAPER_MAX_BYTES + 1))
    writeFile(repo.path, `${PIECE_FOLDER}/bin.dat`, 'a\0b')
  }

  it('/api/site gives the open questions, the pieces with their papers named, never a text or a path of the machine', async () => {
    await setup()
    const { status, body } = await api('GET', '/api/site')
    // The cast holds because /api/site answers this shape
    const site = body as {
      open: { questions: unknown[] }
      pieces: { papers: { name: string }[] }[]
      laws: unknown[]
    }
    expect([status, site.open.questions.length, site.laws.length]).toEqual([200, 1, 2])
    expect(valuesOf(site.pieces[0]?.papers ?? [], 'name')).toContain('1-plan.md')
    const said = JSON.stringify(body)
    expect([said.includes('needle'), said.includes(repo.path.replaceAll('\\', '\\\\'))]).toEqual([false, false])
  })

  it('/api/paper gives a paper as text and HTML, and refuses a path no piece lists alike, a large one, a binary one', async () => {
    await setup()
    const { body } = await api('GET', '/api/paper', { path: PLAN })
    // The cast holds because /api/paper answers this shape
    const paper = body as { text: string; html: string }
    expect(paper.text).toContain('needle')
    expect(paper.html).toContain('data-ref="Q1"')
    expect(paper.html).toContain('&lt;script&gt;')
    writeFile(repo.path, '.env', 'SECRET=1')
    const errorOf = async (path: string) => {
      // The cast holds because /api/paper answers a refusal as { error }
      return ((await api('GET', '/api/paper', { path })).body as { error: string }).error
    }
    const hidden = ['.env', '../x', 'C:\\Windows\\win.ini', '.work/work.db', '.git/config', 'a/../.env', 'a\0b']
    for (const path of hidden) {
      expect(await errorOf(path), path).toBe('no paper of a piece of this week has this path')
    }
    expect(await errorOf(`${PIECE_FOLDER}/big.txt`)).toContain('larger than 256 KB')
    expect(await errorOf(`${PIECE_FOLDER}/bin.dat`)).toContain('is not text')
    writeFile(repo.path, `${PIECE_FOLDER}/exact.txt`, 'x'.repeat(PAPER_MAX_BYTES))
    expect((await api('GET', '/api/paper', { path: `${PIECE_FOLDER}/exact.txt` })).status).toBe(200)
  })

  it('/api/site names no path hidden for safety, but lists a paper too large or not text; /api/paper answers a hidden path as an unknown one, /api/find finds nothing in it', async () => {
    await setup()
    const hidden = ['.git/config', `${PIECE_FOLDER}/.env.made-up`, '.work/made-up.md']
    for (const file of hidden) {
      writeFile(repo.path, file, 'MADE_UP=secret')
    }
    const opened = eventOf('work-opened', { work: 'w-2-old', title: 'old' })
    for (const old of writeEvents(repo.path, '2026-12-13T09:00:00', opened)) {
      // Only an old event names a design and a plan: today's checks refuse them
      withDatabase(repo.path, (db) => {
        const body = JSON.stringify({ ...old, design: hidden[0], plan: hidden[2] })
        return db.prepare('UPDATE events SET body = ? WHERE id = ?').run(body, old.id)
      })
    }
    const site = JSON.stringify((await api('GET', '/api/site')).body)
    expect(
      hidden.filter((file) => {
        return site.includes(file)
      })
    ).toEqual([])
    expect(
      ['big.txt', 'bin.dat'].filter((name) => {
        return site.includes(`"name":"${name}"`)
      })
    ).toHaveLength(2)
    for (const path of [hidden[0], `${PIECE_FOLDER}/.env.made-up`]) {
      const refused = await api('GET', '/api/paper', { path })
      expect(refused, path).toEqual({
        status: 400,
        body: { error: 'no paper of a piece of this week has this path' },
      })
    }
    expect((await api('GET', '/api/find', { q: 'made_up' })).body).toMatchObject({ hits: [] })
  })

  it('/api/agent gives the brief of an agent by its ID and nothing for another; /api/find finds plain text, never a pattern', async () => {
    await setup()
    saveAgentText(repo.path, { agent: 'a1', kind: 'brief', text: 'Do **it**' })
    expect((await api('GET', '/api/agent', { id: 'a1' })).body).toMatchObject({
      brief: { html: expect.stringContaining('<strong>it</strong>') },
    })
    expect(await api('GET', '/api/agent', { id: 'a2' })).toEqual({
      status: 400,
      body: { error: 'no brief or report is kept of an agent of this ID' },
    })
    expect([
      (await api('GET', '/api/agent', { id: "' OR '1'='1" })).status,
      (await api('GET', '/api/find', { q: 'a' })).status,
    ]).toEqual([400, 400])
    expect((await api('GET', '/api/find', { q: 'NEEDLE' })).body).toMatchObject({
      hits: [{ path: PLAN, work: 'w-1-site', line: { n: 3, text: 'needle here' } }],
    })
    expect((await api('GET', '/api/find', { q: '.*' })).body).toMatchObject({ hits: [] })
  })

  it('/api/find finds the paths the commits of a piece and its agents changed, each once with its piece', async () => {
    const work = 'w-1-site'
    const joined = eventOf('agent-joined', { work, by: 'hook', agent: 'a1', role: 'r' })
    writeEvents(repo.path, '2026-12-13T08:00:00', eventOf('work-opened', { work, title: 'site' }), joined)
    const file = (filepath: string) => {
      return {
        path: filepath,
        state: 'changed',
        plus: 1,
        minus: 0,
        committed: false,
        at: '2026-12-13T09:00:00Z',
      } as const
    }
    const entry = {
      at: '2026-12-13T09:00:00Z',
      worktree: '',
      start: 'abc',
      commits: 0,
      files: [file('src/b-find.ts'), file('src/a-find.ts')],
    }
    saveAgentActivityAndPrune(repo.path, { agent: 'a1', activity: entry }, NOW_MS)
    const commits = [{ subject: 's', body: `Work: ${work}`, files: ['src/b-find.ts', 'docs/x.md'] }]
    const request = {
      method: 'GET',
      path: '/api/find',
      query: new URLSearchParams({ q: 'find' }),
      body: undefined,
    }
    const { body } = await answerApiRequest(request, repo.path, { run: gitSaying(commits), now: NOW_MS })
    expect(body).toEqual({
      hits: [
        { path: 'src/b-find.ts', work },
        { path: 'src/a-find.ts', work },
      ],
      more: false,
    })
  })

  it('answers 404 for a path that is no endpoint', async () => {
    expect((await api('GET', '/api/nothing')).status).toBe(404)
  })
})

describe(sharedChangeWatch.name, () => {
  it('tells when a watched file is written, and stops when told', () => {
    vi.useFakeTimers()
    try {
      const changed = vi.fn()
      const stop = sharedChangeWatch(repo.path)(changed)
      vi.advanceTimersByTime(1000)
      writeFile(repo.path, '.claude/laws.json', '{}')
      vi.advanceTimersByTime(500)
      stop()
      writeFile(repo.path, '.claude/laws.json', '{"a":1}')
      vi.advanceTimersByTime(1000)
      expect(changed).toHaveBeenCalledTimes(1)
    } finally {
      vi.useRealTimers()
    }
  })

  it('looks once a tick for all its listeners, tells each of them, and stops looking after the last stops', () => {
    vi.useFakeTimers()
    const stats = vi.spyOn(fs, 'statSync')
    try {
      const listen = sharedChangeWatch(repo.path)
      const statsOfTick = (): number => {
        stats.mockClear()
        vi.advanceTimersByTime(500)
        return stats.mock.calls.length
      }
      const [one, two] = [vi.fn(), vi.fn()]
      const stopOne = listen(one)
      const alone = statsOfTick()
      const stopTwo = listen(two)
      const together = statsOfTick()
      writeFile(repo.path, '.claude/laws.json', '{}')
      vi.advanceTimersByTime(500)
      stopOne()
      stopTwo()
      expect([together, one.mock.calls.length, two.mock.calls.length, vi.getTimerCount()]).toEqual([
        alone,
        1,
        1,
        0,
      ])
    } finally {
      stats.mockRestore()
      vi.useRealTimers()
    }
  })

  it('tells once when a gate log appears, and not while it grows', () => {
    writeEvents(repo.path, '2026-12-13T08:00:00', eventOf('work-opened', { work: 'w-1-site', title: 'site' }))
    vi.useFakeTimers()
    try {
      const changed = vi.fn()
      const stop = sharedChangeWatch(repo.path)(changed)
      const log = `${PIECE_FOLDER}/gate-small-fixes.log`
      const counts = ['started', 'started\npassed (1)'].map((text) => {
        writeFile(repo.path, log, text)
        vi.advanceTimersByTime(500)
        return changed.mock.calls.length
      })
      stop()
      expect(counts).toEqual([1, 1])
    } finally {
      vi.useRealTimers()
    }
  })

  it('tells when a paper of a piece the site shows is added, changed or removed, not one of a folder of no piece', () => {
    writeEvents(repo.path, '2026-12-13T08:00:00', eventOf('work-opened', { work: 'w-1-site', title: 'site' }))
    vi.useFakeTimers()
    try {
      const changed = vi.fn()
      const stop = sharedChangeWatch(repo.path)(changed)
      const looks = [
        () => {
          writeFile(repo.path, PLAN, '### Task 1: A')
        },
        () => {
          writeFile(repo.path, PLAN, '### Task 1: A, longer')
        },
        () => {
          fs.rmSync(path.join(repo.path, PLAN))
        },
        () => {
          writeFile(repo.path, '.work/2026-12-13-w-9-none/a.md', 'a')
        },
      ]
      const counts = looks.map((look) => {
        look()
        vi.advanceTimersByTime(500)
        return changed.mock.calls.length
      })
      stop()
      expect(counts).toEqual([1, 2, 3, 3])
    } finally {
      vi.useRealTimers()
    }
  })
})

describe('POST endpoints', () => {
  const post = async (path: string, fields: Record<string, unknown>) => {
    return (await api('POST', path, fields)).status
  }

  it('/api/answer settles a question as the owner, a second answer is 409 with who settled it, a number none has 400', async () => {
    writeEvents(repo.path, '2026-12-13T08:00:00', ask)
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
    const [put] = writeEvents(repo.path, '2026-12-13T08:00:00', eventOf('deferred', { what: 'w', until: 'u' }))
    // there is one: writeEvents gives each event it writes
    const settle = { type: 'settled', event: put!.id, how: 'done' }
    expect([await post('/api/events', settle), await post('/api/events', settle)]).toEqual([200, 409])
  })

  it('answers 200 for a write that was made when the status file cannot be made again after it', async () => {
    fs.mkdirSync(path.join(repo.path, '.work/status.md'), { recursive: true })
    expect(await post('/api/events', { type: 'note', text: 'kept' })).toBe(200)
    expect(readEvents(repo.path).at(-1)).toMatchObject({ type: 'note', text: 'kept' })
  })

  it('/api/work/open and /api/work/close open and close a piece, answered with its folder where it is now; a second close is 409', async () => {
    // The cast holds because /api/work/open answers the piece, which has its folder
    const opened = (await api('POST', '/api/work/open', { title: 'Laws page' })).body as { folder: string }
    expect(opened).toMatchObject({ handle: 'w-1-laws-page' })
    writeFile(repo.path, `${opened.folder}/a.md`, 'a')
    const close = { work: 'w-1', outcome: 'done' }
    expect(await post('/api/work/close', { ...close, outcome: 'maybe' })).toBe(400)
    const closed = await api('POST', '/api/work/close', close)
    expect(closed).toMatchObject({
      status: 200,
      body: { folder: opened.folder.replace('.work/', '.work/.done/') },
    })
    expect(await post('/api/work/close', close)).toBe(409)
  })

  it('/api/laws/new, change, situation and repeal save the book; a repealed law is refused 409, a draft missing a field 400 naming the field', async () => {
    await saveLawBook(repo.path, LAW_BOOK)
    const law = { ...LAW_BOOK.laws[0], number: undefined, made: undefined, law: 'Be kind.' }
    const statuses = [
      await post('/api/laws/new', { law }),
      await post('/api/laws/change', { number: 3, law: { ...law, law: 'Be kinder.' } }),
      await post('/api/laws/situation', { name: 'WAITING', what: 'w', seenBy: 'hook' }),
      await post('/api/laws/repeal', { number: 3, why: 'too kind' }),
      await post('/api/laws/repeal', { number: 3, why: 'again' }),
      await post('/api/laws/situation', { name: 'lower', what: 'w', seenBy: 'h' }),
    ]
    expect(statuses).toEqual([200, 200, 200, 200, 409, 400])
    for (const path of ['/api/laws/new', '/api/laws/change']) {
      const refused = await api('POST', path, { number: 2, law: { law: 'Only this.' } })
      expect(refused, path).toMatchObject({ status: 400, body: { error: 'when is missing' } })
    }
    const book = readLawBook(repo.path)
    expect(book.laws.at(-1)).toMatchObject({ number: 3, law: 'Be kinder.', repealed: { why: 'too kind' } })
    expect(book.whens).toHaveProperty('WAITING')
  })
})

describe(apiRefusal.name, () => {
  const allowed = { hosts: localHosts(5917), token: 'tok' }
  const ok = { host: '127.0.0.1:5917', origin: 'http://localhost:5917', token: 'tok' }

  it('answers its own page with the token, and refuses a wrong Host, a wrong Origin, a missing or wrong token', () => {
    expect(apiRefusal(ok, allowed)).toBeUndefined()
    const cases = [
      [{ host: 'evil.test:5917' }, 'own local address'],
      [{ host: undefined }, 'own local address'],
      [{ origin: 'http://evil.test' }, 'own page'],
      [{ token: undefined }, 'token'],
      [{ token: 'tok2' }, 'token'],
    ] as const
    for (const [change, why] of cases) {
      expect(apiRefusal({ ...ok, ...change }, allowed)).toContain(why)
    }
  })
})
