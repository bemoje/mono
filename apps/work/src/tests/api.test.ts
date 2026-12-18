import { LAW_BOOK } from './helpers/fixtures'
import { PAPER_MAX_BYTES } from '../works/paperJudging'
import type { RunGit } from '../git/runGit'
import { answerApiRequest } from '../server/apiRoutes'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'node:fs'
import { gitSaying } from './helpers/fixtures'
import { it } from 'vitest'
import { saveAgentText } from '../database/agentTextsTable'
import { newEvent } from './helpers/fixtures'
import path from 'node:path'
import { valuesOf } from './helpers/assertions'
import { readEvents } from '../database/eventsTable'
import { readLawBook } from '../laws/lawBookFile'
import { saveLawBook } from '../laws/saveLawBook'
import { useTempRepo } from './helpers/tempRepo'
import { withDatabase } from '../database/database'
import { writeEvents } from './helpers/tempRepo'
import { writeFileIn } from './helpers/tempRepo'
import { saveAgentActivityAndPrune } from '../database/liveTable'

const repo = useTempRepo()
const NOW_MS = Date.parse('2026-12-13T12:00:00Z')
const WORK_FOLDER = '.work/2026-12-13-w-1-site'
const PLAN = `${WORK_FOLDER}/1-plan.md`
/** When the work was opened: on the day its folder is named by, from UTC-10 to UTC+13. */
const OPENED_AT = '2026-12-13T10:00:00Z'
const HIDDEN_FILES = ['.git/config', `${WORK_FOLDER}/.env.made-up`, '.work/made-up.md']

/** Requests to the API, as the server hands them over, with `run` for git: a GET's fields are its query. */
function apiWith(run: RunGit) {
  return async (method: 'GET' | 'POST', path: string, fields: Record<string, unknown> = {}) => {
    // The cast holds because the tests give a GET's fields as texts only
    const query = new URLSearchParams(method === 'GET' ? (fields as Record<string, string>) : {})
    const request = { method, path, query, body: method === 'POST' ? fields : undefined }
    return await answerApiRequest(request, repo.path, { run, now: NOW_MS })
  }
}
const api = apiWith(gitSaying())
const questionEvent = newEvent('awaiting-owner', { question: 'Build it?', options: ['a'] })

describe('GET endpoints', () => {
  const setup = async () => {
    await saveLawBook(repo.path, LAW_BOOK)
    writeEvents(repo.path, OPENED_AT, questionEvent, newEvent('work-opened', { work: 'w-1-site', title: 'site' }))
    writeFileIn(repo.path, PLAN, '### Task 1: A\nSee Q1 and <script>x</script>\nneedle here\n')
    writeFileIn(repo.path, `${WORK_FOLDER}/big.txt`, 'x'.repeat(PAPER_MAX_BYTES + 1))
    writeFileIn(repo.path, `${WORK_FOLDER}/bin.dat`, 'a\0b')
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
    expect(await errorOf(`${WORK_FOLDER}/big.txt`)).toContain('larger than 256 KB')
    expect(await errorOf(`${WORK_FOLDER}/bin.dat`)).toContain('is not text')
    writeFileIn(repo.path, `${WORK_FOLDER}/exact.txt`, 'x'.repeat(PAPER_MAX_BYTES))
    expect((await api('GET', '/api/paper', { path: `${WORK_FOLDER}/exact.txt` })).status).toBe(200)
  })

  const writeHiddenFiles = () => {
    for (const file of HIDDEN_FILES) {
      writeFileIn(repo.path, file, 'MADE_UP=secret')
    }
    const opened = newEvent('work-opened', { work: 'w-2-old', title: 'old' })
    for (const old of writeEvents(repo.path, '2026-12-13T11:00:00Z', opened)) {
      // Only an old event names a design and a plan: today's checks refuse them
      withDatabase(repo.path, (db) => {
        const body = JSON.stringify({ ...old, design: HIDDEN_FILES[0], plan: HIDDEN_FILES[2] })
        return db.prepare('UPDATE events SET body = ? WHERE id = ?').run(body, old.id)
      })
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

  it('/api/find finds the paths the commits of a work and its agents changed, each once with its work', async () => {
    const work = 'w-1-site'
    const joined = newEvent('agent-joined', { work, by: 'hook', agent: 'a1', role: 'r' })
    writeEvents(repo.path, OPENED_AT, newEvent('work-opened', { work, title: 'site' }), joined)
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
    const { body } = await apiWith(gitSaying(commits))('GET', '/api/find', { q: 'find' })
    expect(body).toEqual({
      hits: [
        { path: 'src/b-find.ts', work },
        { path: 'src/a-find.ts', work },
      ],
      more: false,
    })
  })

  it.skip('should give the tasks, open and closed this week, with their gate passes in /api/site')
  it.skip("should serve a task's gate log and refuse a path in another folder")
  it.skip('should link t-N in a paper only to a task there is')
  it.skip('should find a word in the papers and the changed files of a task')
  it.skip("should give the path of a work's spec in /api/site, and none for an old work")

  it('answers 404 for a path that is no endpoint', async () => {
    expect((await api('GET', '/api/nothing')).status).toBe(404)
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

  it('/api/events settles a blocked and a found thing as done or dropped, once each', async () => {
    const [blocked, found] = writeEvents(
      repo.path,
      OPENED_AT,
      newEvent('blocked', { on: 'ci' }),
      newEvent('found', { where: 'a.ts', what: 'a dead branch' })
    )
    // there are both: writeEvents gives each event it writes
    const settle = (event: string, how: string) => {
      return { type: 'settled', event, how }
    }
    expect(await post('/api/events', settle(blocked!.id, 'done'))).toBe(200)
    expect(await post('/api/events', settle(found!.id, 'dropped'))).toBe(200)
    expect(await post('/api/events', settle(found!.id, 'done'))).toBe(409)
    expect(valuesOf(readEvents(repo.path).slice(-2), 'how')).toEqual(['done', 'dropped'])
  })

  it('answers 200 for a write that was made when the status file cannot be made again after it', async () => {
    fs.mkdirSync(path.join(repo.path, '.work/status.md'), { recursive: true })
    expect(await post('/api/events', { type: 'note', text: 'kept' })).toBe(200)
    expect(readEvents(repo.path).at(-1)).toMatchObject({ type: 'note', text: 'kept' })
  })

  it('/api/work/close closes a work, answered with its folder where it is now; a second close is 409', async () => {
    writeEvents(repo.path, OPENED_AT, newEvent('work-opened', { work: 'w-1-laws-page', title: 'Laws page' }))
    const folder = '.work/2026-12-13-w-1-laws-page'
    writeFileIn(repo.path, `${folder}/a.md`, 'a')
    const close = { work: 'w-1', outcome: 'done' }
    expect(await post('/api/work/close', { ...close, outcome: 'maybe' })).toBe(400)
    const closed = await api('POST', '/api/work/close', close)
    expect(closed).toMatchObject({ status: 200, body: { folder: folder.replace('.work/', '.work/.done/') } })
    expect(await post('/api/work/close', close)).toBe(409)
  })

  it.skip('should close a task by POST /api/task/close')
  it.skip('should refuse POST /api/task/close while an agent of it runs')
  it.skip('should refuse POST /api/task/close as done on a commit no gate pass covers, and close it given up')
  it.skip('should record an event on a task and refuse one on a work and a task')

  it('should answer POST /api/work/open, which is gone, 404', async () => {
    expect(await post('/api/work/open', { title: 'Laws page' })).toBe(404)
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
