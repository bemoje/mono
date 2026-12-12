import { STATUS_PAGE_LOGIC } from '../page/statusPage'
import { STATUS_TABS } from '../page/statusPage'
import type { StatusRow } from '../page/statusPage'
import type { StatusTabSpec } from '../page/statusPage'
/**
 * The status page: a shell that loads only from the repository's own `node_modules` and from beside itself; rows that
 * no text can break, with their Markdown made into HTML and what they name made into links; and the page's own
 * functions that need no document, run in a vm context, where they hand themselves out.
 */
import assert from 'node:assert/strict'
import { describe } from 'vitest'
import { it } from 'vitest'
import { stampScript } from '../page/statusPage'
import { statusData } from '../page/statusPage'
import { statusPage } from '../page/statusPage'
import vm from 'node:vm'
import { withReferences } from '../page/statusPage'

const made = { at: '2026-11-20T09:14:00.000Z', stamp: 's1', root: 'C:/repo', repo: 'o/r' }

const row = (over: Partial<StatusRow> = {}): StatusRow => {
  return {
    tab: 'now',
    id: 'w-31-laws',
    group: 'running',
    state: { word: 'running', tone: 'run' },
    filter: 'open',
    count: 1,
    title: 'laws',
    cells: { name: [{ text: 'w-31' }] },
    blocks: [],
    record: [],
    ...over,
  }
}

interface Hit {
  where?: string
  before?: string
  word?: string
  after?: string
}
interface Logic {
  isFolded(group: { id: string; folded?: true }, tabId: string, st: Record<string, unknown>): boolean
  matchOf(row: unknown, words: string[]): Hit | null
  visibleRows(rows: unknown[], tab: StatusTabSpec, st: Record<string, unknown>): { id: string }[]
  showFor(row: unknown, tab: StatusTabSpec, show: string): string
  tabCount(rows: unknown[], tab: StatusTabSpec, st: Record<string, unknown>): number | ''
  parseHash(hash: string, tabIds: string[], rows: unknown[]): { tab: string; sel: string; dialog: string } | null
  age(now: number, iso: string): string
  answerOf(answerAs: string, option: { say?: string; means: string }): string
  newsOf(row: unknown, live: unknown): string
  stateOf(row: unknown, live: unknown, now: number, quietMs: number): { word: string; tone: string } | null
  filesOf(
    dialog: unknown,
    live: unknown,
    atWork?: string[]
  ): { folder: string; files: { path: string; name: string; committed: boolean; worktree?: string }[] }[]
}

/** A value made in the vm's own realm, as one of this realm: what `deepEqual` can compare. */
const here = <T>(value: T): T => {
  return value === undefined ? value : (JSON.parse(JSON.stringify(value)) as T)
}

/** The page's functions that need no document, as the page itself runs them. */
function pageLogic(): Logic {
  const context: Record<string, unknown> = {}
  context.globalThis = context
  vm.runInNewContext(STATUS_PAGE_LOGIC, context)
  const logic = context.statusLogic as Record<string, (...args: unknown[]) => unknown>
  return Object.fromEntries(
    Object.entries(logic).map(([name, run]) => {
      return [
        name,
        (...args: unknown[]) => {
          return here(run(...args))
        },
      ]
    })
  ) as unknown as Logic
}

/** The rows as the page is given them. */
function dataOf(rows: readonly StatusRow[]): {
  rows: Record<string, unknown>[]
  tabs: StatusTabSpec[]
  root: string
} {
  const text = statusData(rows, made)
  const window: Record<string, unknown> = {}
  vm.runInNewContext(text, { window })
  return here(window.statusData as { rows: Record<string, unknown>[]; tabs: StatusTabSpec[]; root: string })
}

const tab = (id: string) => {
  return STATUS_TABS.find((one) => {
    return one.id === id
  })!
}

describe('statusPage', () => {
  it('is a shell that loads only from node_modules and from beside itself', () => {
    const html = statusPage()
    assert.match(html, /^<!doctype html>/i)
    assert.ok(!/(src|href)="https?:/.test(html))
    assert.ok(!/(src|href)="\/\//.test(html))
    assert.ok(!/@import|url\(/.test(html))
    const loaded = [...html.matchAll(/<(?:script|link)[^>]*\s(?:src|href)="([^"]+)"/g)].map((match) => {
      return match[1]
    })
    assert.deepEqual(loaded, [
      '../node_modules/vuetify/dist/vuetify.min.css',
      '../node_modules/vue/dist/vue.global.prod.js',
      '../node_modules/vuetify/dist/vuetify.min.js',
      'status.data.js',
    ])
    // The same text every time: nothing of the rows is in it
    assert.equal(html, statusPage())
    assert.equal(stampScript('s1'), 'window.statusStamp = "s1";\n')
    // When the views were made rides with the stamp: the rows may stay the same while they are made anew
    assert.equal(
      stampScript('s1', '2026-11-20T09:14:00.000Z'),
      'window.statusStamp = "s1";\nwindow.statusStampAt = "2026-11-20T09:14:00.000Z";\n'
    )
    assert.ok(html.includes("STAMP_VARIABLE + 'At'"))
    assert.ok(html.includes("window['statusStamp']") || html.includes("STAMP_VARIABLE = 'statusStamp'"))
  })

  it('gives rows no text can break, their Markdown as HTML, and what they name as links', () => {
    const evil = '</script><script>alert(1)</script>'
    const data = dataOf([
      row({
        title: evil,
        full: { md: `Uses \`takesRoom\`; see Q7 and LAW-3. ${evil}` },
        cells: { name: [{ text: 'w-31' }], who: [{ md: '**bold** and w-31' }] },
        blocks: [[{ lines: [{ key: [{ text: 'Why' }], value: [{ md: 'because of w-31-laws' }] }] }]],
        dialogs: [
          {
            id: 'paper:a.md',
            kind: 'paper',
            title: 'a.md',
            paper: { name: '1795111735000-a.md', path: '.work/x/a.md', text: '# Head\n\n<b>raw</b>' },
          },
          { id: 'paper:b.bin', kind: 'paper', title: 'b.bin', paper: { name: 'b.bin', path: '.work/x/b.bin' } },
        ],
      }),
      row({ tab: 'waiting', id: 'Q7', group: 'decide', title: 'Now?' }),
      row({ tab: 'laws', id: 'LAW-3', group: 'standing', title: 'A law' }),
    ])
    assert.ok(!statusData([row({ title: evil })], made).includes('</script>'))
    const first = data.rows[0] as {
      title: string
      full: { html: string }
      cells: { who: { html: string }[] }
      blocks: { lines: { value: { html: string }[] }[] }[][]
      dialogs: { paper: { html: string; text: string } }[]
    }
    assert.equal(first.title, evil)
    // Raw HTML is text, never a tag; code is code; what is named is a link to its row, or to GitHub
    assert.ok(!first.full.html.includes('<script>'))
    assert.ok(first.full.html.includes('<code>takesRoom</code>'))
    assert.ok(first.full.html.includes('<a href="#" data-ref="Q7">Q7</a>'))
    assert.ok(first.full.html.includes('<a href="#" data-ref="LAW-3">LAW-3</a>'))
    assert.equal(first.cells.who[0]!.html, '<strong>bold</strong> and <a href="#" data-ref="w-31-laws">w-31</a>')
    assert.ok(first.blocks[0]![0]!.lines[0]!.value[0]!.html.includes('data-ref="w-31-laws"'))
    assert.ok(first.dialogs[0]!.paper.html.includes('<h1>Head</h1>'))
    assert.ok(!first.dialogs[0]!.paper.html.includes('<b>raw</b>'))
    assert.match(first.dialogs[1]!.paper.html, /too large or is not text/)
    assert.equal(data.root, 'C:/repo')
    assert.deepEqual(
      data.tabs.map((one) => {
        return one.id
      }),
      ['now', 'waiting', 'decisions', 'laws', 'timeline']
    )
  })

  it('withReferences leaves a path, a link and code alone', () => {
    const known = { ids: new Set(['Q7', 'w-31-laws']), pieces: new Map([[31, 'w-31-laws']]) }
    assert.equal(
      withReferences('in .work/2026-12-12-w-31-laws/notes.md', known),
      'in .work/2026-12-12-w-31-laws/notes.md'
    )
    assert.equal(
      withReferences('w-31-laws and w-99', known),
      '<a href="#" data-ref="w-31-laws">w-31-laws</a> and w-99'
    )
    assert.equal(withReferences('<code>Q7</code> <a href="x">Q7</a>', known), '<code>Q7</code> <a href="x">Q7</a>')
    assert.equal(withReferences('Q8 and Q7.', known), 'Q8 and <a href="#" data-ref="Q7">Q7</a>.')
    assert.equal(withReferences('w-31', known), '<a href="#" data-ref="w-31-laws">w-31</a>')
  })
})

describe("the page's own functions", () => {
  const logic = pageLogic()
  const data = dataOf([
    row({ atWork: ['a1'], newsAt: '2026-11-20T09:00:00.000Z' }),
    row({
      id: 'w-30-docs',
      was: ['w-30'],
      group: 'finished',
      filter: 'done',
      count: undefined,
      title: 'docs',
      blocks: [
        [{ label: 'Events', lines: [{ key: [{ text: '09:00' }], value: [{ md: 'the cache map was fixed' }] }] }],
      ],
      dialogs: [
        { id: 'files', kind: 'files', title: 'Files changed', agents: ['a1'], committed: ['src/a.ts', 'b.md'] },
      ],
    }),
    row({ tab: 'waiting', id: 'Q7', was: ['1795-abc'], group: 'decide', title: 'Now?' }),
    row({ tab: 'waiting', id: 'Q8', group: 'answered', filter: 'done', count: undefined, title: 'Which?' }),
    row({ tab: 'laws', id: 'LAW-4', group: 'standing', count: 3, title: 'A law' }),
    row({ tab: 'laws', id: 'LAW-2', group: 'standing', count: 0, title: 'Another law' }),
    row({ tab: 'timeline', id: 'e1', group: 'noise', count: undefined, title: 'session started' }),
    row({ tab: 'timeline', id: 'e2', group: 'event', count: undefined, title: 'a note about caches' }),
  ])
  const { rows } = data
  const ids = (found: { id: string }[]) => {
    return found.map((one) => {
      return one.id
    })
  }

  it('shows a tab by its categories or its filter, and the search looks into what a row holds', () => {
    const now = tab('now')
    assert.deepEqual(ids(logic.visibleRows(rows, now, { cats: ['running', 'finished'], q: '' })), [
      'w-31-laws',
      'w-30-docs',
    ])
    assert.deepEqual(ids(logic.visibleRows(rows, now, { cats: ['finished'], q: '' })), ['w-30-docs'])
    // The filter is not asked on a tab of categories
    assert.deepEqual(ids(logic.visibleRows(rows, now, { cats: ['finished'], show: 'open', q: '' })), ['w-30-docs'])
    const waiting = tab('waiting')
    assert.deepEqual(ids(logic.visibleRows(rows, waiting, { show: 'open', q: '' })), ['Q7'])
    assert.deepEqual(ids(logic.visibleRows(rows, waiting, { show: 'done', q: '' })), ['Q8'])
    assert.deepEqual(ids(logic.visibleRows(rows, waiting, { show: 'all', q: '' })), ['Q7', 'Q8'])
    // The timeline hides its noise until asked, and a search looks past that
    const timeline = tab('timeline')
    assert.deepEqual(ids(logic.visibleRows(rows, timeline, { show: 'open', q: '' })), ['e2'])
    assert.deepEqual(ids(logic.visibleRows(rows, timeline, { noise: true, q: '' })), ['e1', 'e2'])
    assert.deepEqual(ids(logic.visibleRows(rows, timeline, { q: 'session' })), ['e1'])
    // Every word must be found; a word found only inside the row says where
    assert.deepEqual(ids(logic.visibleRows(rows, now, { cats: ['running', 'finished'], q: 'cache MAP' })), [
      'w-30-docs',
    ])
    assert.deepEqual(ids(logic.visibleRows(rows, now, { cats: ['running', 'finished'], q: 'cache nothing' })), [])
    const hit = logic.matchOf(rows[1], ['cache'])!
    assert.deepEqual(
      [hit.where, hit.before, hit.word, hit.after],
      ['Events', '09:00 the ', 'cache', ' map was fixed']
    )
    assert.deepEqual(logic.matchOf(rows[1], ['docs']), {})
    assert.equal(logic.matchOf(rows[1], ['absent']), null)
    // A file its commits changed is found too
    assert.equal(logic.matchOf(rows[1], ['src/a.ts'])!.where, 'files changed')
  })

  it('shows a row jumped to: the filter stays when it shows the row, else it is All', () => {
    const [q7, q8] = [rows[2], rows[3]]
    assert.deepEqual(
      [
        logic.showFor(q7, tab('waiting'), 'open'),
        logic.showFor(q7, tab('waiting'), 'done'),
        logic.showFor(q8, tab('waiting'), 'open'),
        logic.showFor(q8, tab('waiting'), 'done'),
        logic.showFor(q8, tab('waiting'), 'all'),
        // A tab of categories or with no filter keeps what it has
        logic.showFor(rows[1], tab('now'), 'open'),
        logic.showFor(rows[7], tab('timeline'), 'done'),
      ],
      ['open', 'all', 'all', 'done', 'all', 'open', 'done']
    )
  })

  it('a folded group hides its rows until asked, and a search shows what matches in it', () => {
    const folded = { id: 'old', folded: true as const }
    assert.equal(logic.isFolded(folded, 'now', { q: '' }), true)
    assert.equal(logic.isFolded(folded, 'now', { q: '', unfold: { 'now/old': true } }), false)
    assert.equal(logic.isFolded(folded, 'now', { q: 'a word' }), false)
    assert.equal(logic.isFolded({ id: 'idle' }, 'now', { q: '' }), false)
  })

  it('counts what is open on a tab, and what matches while a search is on', () => {
    const st = { show: 'open', cats: ['running', 'finished'], q: '' }
    assert.equal(logic.tabCount(rows, tab('now'), st), 1)
    assert.equal(logic.tabCount(rows, tab('waiting'), st), 1)
    assert.equal(logic.tabCount(rows, tab('laws'), st), 3)
    assert.equal(logic.tabCount(rows, tab('timeline'), st), '')
    assert.equal(logic.tabCount(rows, tab('now'), { ...st, q: 'docs' }), 1)
    assert.equal(logic.tabCount(rows, tab('timeline'), { ...st, q: 'caches' }), 1)
    assert.equal(logic.tabCount(rows, tab('laws'), { ...st, q: 'caches' }), 0)
    // A search counts what the tab would show: not what its categories or its filter hide
    assert.equal(logic.tabCount(rows, tab('now'), { ...st, cats: ['running'], q: 'docs' }), 0)
    assert.equal(logic.tabCount(rows, tab('waiting'), { ...st, q: 'which' }), 0)
    assert.equal(logic.tabCount(rows, tab('waiting'), { ...st, show: 'all', q: 'which' }), 1)
  })

  it('reads an address: a tab, a row by its name or one it had, a dialog of the row', () => {
    const tabs = STATUS_TABS.map((one) => {
      return one.id
    })
    assert.deepEqual(logic.parseHash('#waiting/Q7', tabs, rows), { tab: 'waiting', sel: 'Q7', dialog: '' })
    assert.deepEqual(logic.parseHash('#waiting/1795-abc', tabs, rows), { tab: 'waiting', sel: 'Q7', dialog: '' })
    assert.deepEqual(logic.parseHash('#now/w-30/files', tabs, rows), {
      tab: 'now',
      sel: 'w-30-docs',
      dialog: 'files',
    })
    assert.deepEqual(logic.parseHash('#now/gone/files', tabs, rows), { tab: 'now', sel: '', dialog: '' })
    assert.deepEqual(logic.parseHash('#laws', tabs, rows), { tab: 'laws', sel: '', dialog: '' })
    assert.equal(logic.parseHash('#work/w-31', tabs, rows), null)
    assert.equal(logic.parseHash('', tabs, rows), null)
  })

  it('says an age in a word, and what an option copies', () => {
    const now = Date.parse('2026-11-20T10:00:00.000Z')
    const ago = (ms: number) => {
      return logic.age(now, new Date(now - ms).toISOString())
    }
    assert.deepEqual(
      [ago(3_000), ago(25_000), ago(4 * 60_000), ago(5 * 3_600_000), ago(3 * 86_400_000)],
      ['now', '20 s', '4 min', '5 h', '3 d']
    )
    assert.match(ago(30 * 86_400_000), /^\d+ Oct$/)
    assert.equal(logic.age(now, 'not a time'), '')
    assert.equal(logic.answerOf('Q29', { say: 'unless', means: 'An unless for the tooling.' }), 'Q29 unless')
    assert.equal(logic.answerOf('Q7', { means: 'Yes, now' }), 'Q7 Yes, now')
  })

  it('takes an agent at work for news of its row, and calls the row quiet when there is none for long', () => {
    const now = Date.parse('2026-11-20T10:00:00.000Z')
    const quiet = 30 * 60_000
    const live = { a1: { at: '2026-11-20T09:50:00.000Z', files: [] } }
    assert.equal(logic.newsOf(rows[0], {}), '2026-11-20T09:00:00.000Z')
    assert.equal(logic.newsOf(rows[0], live), '2026-11-20T09:50:00.000Z')
    assert.deepEqual(logic.stateOf(rows[0], live, now, quiet), { word: 'running', tone: 'run' })
    assert.deepEqual(logic.stateOf(rows[0], {}, now, quiet), { word: 'quiet 1 h', tone: 'attn' })
    // A row with nobody at work is never quiet
    assert.deepEqual(logic.stateOf(rows[1], {}, now, quiet), { word: 'running', tone: 'run' })
  })

  it("lays an agent's live files over what the commits say, by folder", () => {
    const dialog = (rows[1] as { dialogs: unknown[] }).dialogs[0]
    const live = {
      a1: {
        at: '2026-11-20T09:50:00.000Z',
        worktree: '.claude/worktrees/agent-a1',
        files: [
          {
            path: 'src/a.ts',
            state: 'changed',
            plus: 3,
            minus: 1,
            committed: false,
            at: '2026-11-20T09:50:00.000Z',
          },
          {
            path: 'src/new.ts',
            state: 'added',
            plus: 9,
            minus: 0,
            committed: false,
            at: '2026-11-20T09:40:00.000Z',
          },
        ],
      },
    }
    const groups = logic.filesOf(dialog, live, ['a1'])
    assert.deepEqual(
      groups.map((group) => {
        return [
          group.folder,
          group.files.map((file) => {
            return [file.name, file.committed]
          }),
        ]
      }),
      [
        ['.', [['b.md', true]]],
        [
          'src',
          [
            ['a.ts', false],
            ['new.ts', false],
          ],
        ],
      ]
    )
    assert.equal(groups[1]!.files[0]!.worktree, '.claude/worktrees/agent-a1')
    // An agent that has stopped has no worktree to open a file from
    assert.equal(logic.filesOf(dialog, live, [])[1]!.files[0]!.worktree, '')
    assert.deepEqual(
      logic.filesOf(dialog, {}).map((group) => {
        return group.files.length
      }),
      [1, 1]
    )
  })
})
