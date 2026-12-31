import { answerApiRequest } from '../../src/server/apiRoutes'
import { describe } from 'vitest'
import { directoryOfHandle } from '../../src/works/workNames'
import { expect } from 'vitest'
import fs from 'node:fs'
import { gateLogName } from '../../src/gates/gateLogs'
import { gitSaying } from '../helpers/fixtures'
import { initGitRepo } from '../helpers/gitRepo'
import { it } from 'vitest'
import { newEvent } from '../helpers/fixtures'
import { openSeededWork } from '../helpers/pageSeed'
import os from 'node:os'
import { PAGE_NOW } from '../helpers/pageSeed'
import { PAGE_OPENED_AT } from '../helpers/pageSeed'
import path from 'node:path'
import { readEvents } from '../../src/database/eventsTable'
import type { RunGit } from '../../src/git/runGit'
import { saveRunningGate } from '../helpers/pageSeed'
import { useTempRepo } from '../helpers/tempRepo'
import { worktreePathOf } from '../../src/git/worktrees'
import { writeEvents } from '../helpers/tempRepo'
import { writeFileIn } from '../helpers/tempRepo'

const repo = useTempRepo()
const HANDLE = 'w-1-front'

/** Requests to the API as the server hands them over, with `run` for git, at `PAGE_NOW`. */
function apiWith(run: RunGit) {
  return async (method: 'GET' | 'POST', route: string, fields: Record<string, string> = {}) => {
    const query = new URLSearchParams(method === 'GET' ? fields : {})
    const request = { method, path: route, query, body: method === 'POST' ? fields : undefined }
    const isAlive = () => {
      return true
    }
    return await answerApiRequest(request, repo.path, { run, now: PAGE_NOW, isAlive })
  }
}

const api = apiWith(gitSaying())

const startedRunWithLog = (text: string) => {
  const startedAt = '2026-12-13T11:59:00.000Z'
  const run = saveRunningGate(repo.path, startedAt, HANDLE)
  const log = gateLogName({ gate: 'prepush', startedAt })
  writeFileIn(repo.path, log, text)
  return { run: String(run), log: path.join(repo.path, log) }
}

describe(answerApiRequest.name, () => {
  it('should answer with no absolute path and no hidden file', { timeout: 60_000 }, async () => {
    const { run, git } = initGitRepo(repo.path)
    openSeededWork(repo.path, HANDLE, '1: Build (build, sonnet)')
    const worktree = worktreePathOf(repo.path, HANDLE)
    git('worktree', 'add', '--quiet', '-b', HANDLE, worktree, 'dev')
    writeFileIn(worktree, '.env', 'MADE_UP=secret')
    writeFileIn(worktree, 'src/a.ts', 'a\n')
    writeFileIn(repo.path, `${directoryOfHandle(PAGE_OPENED_AT, HANDLE)}/.env.made-up`, 'MADE_UP=secret')
    writeEvents(
      repo.path,
      PAGE_OPENED_AT,
      newEvent('agent-joined', { work: HANDLE, agent: 'a1', role: 'subtask-1' }),
      newEvent('awaiting-owner', { work: HANDLE, question: 'Build it?', options: ['Yes'], pick: 'Yes' })
    )
    const gate = startedRunWithLog('one\n')
    // Git runs where it is asked to: the worktree is read in the worktree
    const realApi = apiWith((args, cwd) => {
      return run(['-C', cwd, ...args], cwd)
    })
    const asked: [string, Record<string, string>][] = [
      ['/api/shell', {}],
      ['/api/front', {}],
      ['/api/work', { name: 'w-1' }],
      ['/api/laws', {}],
      ['/api/things', {}],
      ['/api/find', { q: 'made' }],
      ['/api/find', { q: 'a.ts' }],
      ['/api/gate', { run: gate.run }],
      ['/api/paper', { path: '.env' }],
    ]

    const answers = []
    for (const [route, fields] of asked) {
      answers.push(await realApi('GET', route, fields))
    }

    const said = JSON.stringify(answers).replaceAll('\\\\', '/').toLowerCase()
    // The answers did read the worktree
    expect(said).toContain('src/a.ts')
    for (const directory of [os.tmpdir(), fs.realpathSync.native(os.tmpdir())]) {
      expect(said).not.toContain(directory.replaceAll('\\', '/').toLowerCase())
    }
    expect(said).not.toContain('.env')
    expect(said).not.toContain('secret')
  })

  it('should open the log of a gate run by its row, and nothing a request names', async () => {
    const gate = startedRunWithLog('one\n')
    writeFileIn(repo.path, '.env', 'MADE_UP=secret\n')
    const first = await api('GET', '/api/gate', { run: gate.run })
    expect(first.body).toMatchObject({ isFound: true, outcome: 'running', text: 'one\n', isAnew: true })
    // The cast holds because the route answers a found log, as expected above
    const { point } = first.body as { point: string }

    fs.appendFileSync(gate.log, 'two\n')
    const next = await api('GET', '/api/gate', { run: gate.run, point })
    expect(next.body).toMatchObject({ text: 'two\n', isAnew: false })

    const forged = Buffer.from(JSON.stringify({ log: '.env', offset: 3 })).toString('base64url')
    const namings: Record<string, string>[] = [
      { path: '.env' },
      { log: '.env', file: '../.env' },
      { point: forged },
    ]
    for (const named of namings) {
      const { body } = await api('GET', '/api/gate', { run: gate.run, ...named })
      expect(body, JSON.stringify(named)).toMatchObject({ text: 'one\ntwo\n', isAnew: true })
    }
    await expect(api('GET', '/api/gate', { run: '99' })).resolves.toEqual({
      status: 200,
      body: { isFound: false },
    })
    await expect(api('GET', '/api/gate', { run: '../.env' })).resolves.toMatchObject({ status: 400 })
    await expect(api('GET', '/api/gate', { run: gate.run, point: 'not a point' })).resolves.toEqual({
      status: 400,
      body: { error: 'point is not one this server gave' },
    })
  })

  it('should take an asking to start something left open once', async () => {
    // Written now: a write settles away what was over more than a week ago
    const now = new Date().toISOString()
    const written = writeEvents(
      repo.path,
      now,
      newEvent('deferred', { what: 'Dark mode', until: 'later' }),
      newEvent('found', { where: 'a.ts', what: 'A bug' }),
      newEvent('blocked', { on: 'A login' })
    )
    // there are three: writeEvents gives each event it writes
    const [deferred, found, blocked] = written.map(({ id }) => {
      return id
    }) as [string, string, string]
    writeEvents(
      repo.path,
      now,
      newEvent('settled', { event: found, how: 'done' }),
      newEvent('work-opened', { work: HANDLE, title: 'front', from: blocked })
    )
    const start = async (item: string) => {
      return await api('POST', '/api/start', { item })
    }

    await expect(start(deferred)).resolves.toMatchObject({ status: 200 })
    const asked = readEvents(repo.path).at(-1)
    expect(asked).toMatchObject({ type: 'start-asked', by: 'owner', event: deferred })
    expect([asked?.work, asked?.task]).toEqual([undefined, undefined])

    const refusals = [await start(deferred), await start(found), await start(blocked)]

    expect(refusals).toMatchObject([
      { status: 400, body: { error: expect.stringContaining('before') } },
      { status: 409 },
      { status: 400, body: { error: expect.stringContaining(`${HANDLE} was opened from`) } },
    ])
    const askings = readEvents(repo.path).filter(({ type }) => {
      return type === 'start-asked'
    })
    expect(askings).toHaveLength(1)
  })
})
