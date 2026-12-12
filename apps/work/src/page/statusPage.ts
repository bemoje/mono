/**
 * The status page (README, "The two views"): what it is given, and the files it is made of. Opened from disk, it
 * loads nothing from the net: Vue and Vuetify come from the repository's own `node_modules` (`../node_modules/`), and
 * its rows from a file beside it.
 *
 * - `.work/status.html` is the shell (./statusPageShell.ts): the same text every time.
 * - `.work/status.data.js` holds the rows (`window.statusData`). The page loads it again when the stamp
 *   (`.work/status.stamp.js`) has changed, and draws the new rows without loading itself again, so open rows, an open
 *   dialog and the place on the page stay.
 * - `.work/status.live.js` (../status/statusLive.ts) holds what the agents at work are doing; the page loads it every
 *   few seconds.
 *
 * The page is given typed values, never strings to guess from: a link, a time, a path each say what they are. Markdown
 * is made into HTML here, with raw HTML off, never in the page.
 */
import MarkdownIt from 'markdown-it'
import { PAGE_APP } from './statusPageShell'
import { PAGE_LOGIC } from './statusPageShell'
import { PAGE_STYLE } from './statusPageShell'
import { PAGE_TEMPLATES } from './statusPageShell'

export type StatusTab = 'now' | 'waiting' | 'decisions' | 'laws' | 'timeline'
export type StatusTone = 'open' | 'run' | 'attn' | 'done' | 'idle'

/** One thing in a cell or a line, drawn as what it is. */
export type StatusValue =
  | { readonly text: string }
  /** Secondary words. */
  | { readonly dim: string }
  /** Markdown; the page gets it as `html`. */
  | { readonly md: string }
  /** ISO; shown in local time with its age, or as its `age` alone ("28 min"), its `clock` ("05:50"), or `short` (the clock today, else the day). */
  | { readonly time: string; readonly as?: 'age' | 'clock' | 'short' }
  /** A commit's hash, shown short: a link to it on GitHub when the origin is there (one not pushed yet is not found). */
  | { readonly commit: string }
  /** A path from the main checkout, a link that opens the file in VS Code. */
  | { readonly file: string; readonly label?: string }
  /** A path shown as text with a button that copies it. */
  | { readonly folder: string }
  /** A jump to another row: `Q15`, `LAW-4`, a piece's handle. Its label, when it has one, is shown in place of the name. */
  | { readonly ref: string; readonly label?: string }
  | { readonly code: string }
  | { readonly state: string; readonly tone: StatusTone }
  /** A button that opens one of the row's dialogs. */
  | { readonly dialog: string; readonly label: string }
  /** Something of an agent at work, from the live file: its count of changed files (`count` in short, `files` with the lines and the button), what it is doing `now`, its last `sign` of life. */
  | { readonly live: 'count' | 'files' | 'now' | 'sign'; readonly agent: string }

export type StatusLine = {
  readonly key: readonly StatusValue[]
  readonly value: readonly StatusValue[]
}

export type StatusSection = {
  readonly label?: string
  /** The one line that sums it up; with it the section opens and closes. */
  readonly sum?: string
  /** Closed from the start: a long one. */
  readonly closed?: true
  readonly lines: readonly StatusLine[]
  /** The button under its lines, and the dialog it opens: "All 140 tasks". */
  readonly more?: string
  readonly dialog?: string
}

export type StatusPaper = {
  /** Its base name. */
  readonly name: string
  /** Its path from the main checkout, shown and copied. */
  readonly path: string
  /** Its text; Markdown when the name ends with `.md`. None for a file too large or not text. */
  readonly text?: string
}

/** What is long, or looked at rarely, opens over the page. */
export type StatusDialog =
  | {
      readonly id: string
      readonly kind: 'lines'
      readonly title: string
      readonly sum?: string
      readonly groups: readonly { readonly label?: string; readonly lines: readonly StatusLine[] }[]
    }
  | {
      readonly id: string
      readonly kind: 'paper'
      readonly title: string
      readonly sum?: string
      readonly paper: StatusPaper
    }
  | {
      readonly id: string
      readonly kind: 'files'
      readonly title: string
      readonly sum?: string
      /** The agents whose live files it follows. */
      readonly agents: readonly string[]
      /** What the commits say, for when no agent is at work any more. */
      readonly committed: readonly string[]
    }

export type StatusOption = {
  /** What the button says and copies after the question's number; none for an old question. */
  readonly say?: string
  readonly means: string
  readonly pick?: true
}

export type StatusRow = {
  readonly tab: StatusTab
  /** Its name in the address: `Q15`, a piece's handle, `LAW-4`, an event's id. */
  readonly id: string
  /** Other names an old address may hold. */
  readonly was?: readonly string[]
  readonly group: string
  readonly state?: { readonly word: string; readonly tone: StatusTone }
  /** What the Open / Done / All filter goes by. */
  readonly filter: 'open' | 'done'
  /** How much it adds to its tab's number while it is open: 1 for most, a law its open matters. */
  readonly count?: number
  /** Its text as plain words: the closed row, the label, the search. Never a second wording of `full`. */
  readonly title: string
  /** The same text with its Markdown, shown in the title's cell when the row is open. */
  readonly full?: { readonly md: string }
  /** By column id. A column not named is an empty cell. `state`, `title` and `news` are drawn from the row itself. */
  readonly cells: Readonly<Record<string, readonly StatusValue[]>>
  /** When the newest thing known about it came in. */
  readonly newsAt?: string
  /** Its agents at work: their live entries are news of the row too, and with none of it for long the row reads quiet. */
  readonly atWork?: readonly string[]
  /** When it ended: what the mark `new` goes by. */
  readonly endedAt?: string
  /** `Q29`: what an option's button copies in front of its word. */
  readonly answerAs?: string
  readonly options?: readonly StatusOption[]
  /** One block of sections, or several side by side (a piece of work: its lines, papers and agents; tasks; events). */
  readonly blocks: readonly (readonly StatusSection[])[]
  /** Everything else the thing holds: who recorded it, when, its id. */
  readonly record: readonly StatusLine[]
  readonly dialogs?: readonly StatusDialog[]
}

export type StatusColumn = {
  readonly id: string
  readonly label: string
  /** `96px`, or `1fr` for the one that grows (it stops at 760px). */
  readonly width: string
  readonly right?: true
  /** Hidden when the window is narrower than this, in px. */
  readonly hideBelow?: number
}

export type StatusGroup = {
  readonly id: string
  readonly label: string
  readonly note?: string
  /** Shown also with no rows, saying this. */
  readonly empty?: string
  /** The tab that holds all of what this group shows some of: a link to it stands in the group's heading. */
  readonly jump?: StatusTab
  /** Its rows are hidden until asked for: its heading says how many and has a button. A search shows what matches. */
  readonly folded?: true
}

export type StatusTabSpec = {
  readonly id: StatusTab
  readonly label: string
  readonly columns: readonly StatusColumn[]
  readonly groups: readonly StatusGroup[]
  /** Its groups are categories to choose among, several at once, in place of the Open / Done / All filter. */
  readonly chips?: true
  /** Its rows are neither open nor done: the Open / Done / All filter is not shown for it. */
  readonly filterless?: true
}

const NEWS: StatusColumn = { id: 'news', label: 'Last news', width: '72px', right: true }
const WORK: StatusColumn = { id: 'work', label: 'Work', width: '56px' }
const STATE: StatusColumn = { id: 'state', label: 'State', width: '96px' }

/** The tabs, each with its columns and its groups, in the order shown. */
export const STATUS_TABS: readonly StatusTabSpec[] = [
  {
    id: 'now',
    label: 'Now',
    chips: true,
    columns: [
      { id: 'name', label: '', width: '56px' },
      STATE,
      { id: 'title', label: 'What', width: '1fr' },
      { id: 'design', label: 'Design', width: '52px', hideBelow: 1100 },
      { id: 'plan', label: 'Plan', width: '44px', hideBelow: 1100 },
      { id: 'who', label: 'Who is on it, or what it holds up', width: '280px', hideBelow: 1100 },
      { id: 'tasks', label: 'Tasks', width: '80px', right: true, hideBelow: 700 },
      NEWS,
    ],
    groups: [
      {
        id: 'you',
        label: 'Waiting on you',
        note: 'what holds something up, then the newest',
        empty: 'Nothing is asked of you.',
        jump: 'waiting',
      },
      { id: 'running', label: 'Running' },
      { id: 'claude', label: 'Waiting on Claude', note: 'nothing for you to do' },
      { id: 'next', label: 'Next, in order' },
      { id: 'idle', label: 'Open, nothing running' },
      { id: 'finished', label: 'Finished this week' },
    ],
  },
  {
    id: 'waiting',
    label: 'Waiting on you',
    columns: [
      { id: 'name', label: 'Q', width: '44px' },
      STATE,
      { id: 'title', label: 'What is asked', width: '1fr' },
      { id: 'holds', label: 'Holds up', width: '220px', hideBelow: 1100 },
      WORK,
      NEWS,
    ],
    groups: [
      { id: 'decide', label: 'Yours to decide' },
      { id: 'do', label: 'Yours to do', note: 'only you can do or confirm these' },
      { id: 'later', label: 'Put off' },
      { id: 'answered', label: 'Answered' },
    ],
  },
  {
    id: 'decisions',
    label: 'Decisions',
    filterless: true,
    columns: [
      { id: 'by', label: 'By', width: '110px' },
      WORK,
      { id: 'title', label: 'What was decided', width: '1fr' },
      NEWS,
    ],
    groups: [{ id: 'open', label: 'Of the work that is open', note: 'each is a thought, not a rule' }],
  },
  {
    id: 'laws',
    label: 'Laws',
    columns: [
      { id: 'name', label: 'Law', width: '70px' },
      { id: 'severity', label: 'Severity', width: '100px' },
      { id: 'title', label: 'The law', width: '1fr' },
      { id: 'matters', label: 'Open matters', width: '150px' },
      NEWS,
    ],
    groups: [
      { id: 'proposed', label: 'Proposed' },
      { id: 'standing', label: 'Standing' },
      { id: 'repealed', label: 'Repealed' },
    ],
  },
  {
    id: 'timeline',
    label: 'Timeline',
    filterless: true,
    columns: [
      { id: 'time', label: 'Time', width: '56px' },
      { id: 'what', label: 'What', width: '130px' },
      WORK,
      { id: 'title', label: '', width: '1fr' },
    ],
    // Its groups are the days, made by the page from each row's time
    groups: [],
  },
]

/** An agent at work whose row has had no news for this long reads "quiet". */
const QUIET_MS = 30 * 60 * 1000

/** The name of the variable `status.stamp.js` sets and the page reads. */
const STAMP_VARIABLE = 'statusStamp'

function escapeHtml(text: string): string {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
}

/** JSON that can stand in a script: no `<`, and the two line separators escaped. */
function jsonForScript(value: unknown): string {
  return JSON.stringify(value)
    .replaceAll('<', '\\u003c')
    .replace(new RegExp(String.fromCharCode(0x20_28), 'g'), '\\u2028')
    .replace(new RegExp(String.fromCharCode(0x20_29), 'g'), '\\u2029')
}

/** What a reference in a text may name: the rows there are, and the pieces of work by their number. */
type Known = {
  readonly ids: ReadonlySet<string>
  /** A piece's row by its number. */
  readonly pieces: ReadonlyMap<number, string>
}

/**
 * `html` with what its text names made into links that jump to that row (`data-ref`): `Q12`, `LAW-3`, a piece's
 * handle and `w-7`. Only in text: never inside a tag, a link or code.
 */
export function withReferences(html: string, known: Known): string {
  let skip = 0
  return html
    .split(/(<[^>]*>)/)
    .map((part) => {
      if (part.startsWith('<')) {
        if (/^<(a|code|pre)\b/i.test(part)) {
          skip += 1
        } else if (/^<\/(a|code|pre)>/i.test(part) && skip > 0) {
          skip -= 1
        }
        return part
      }
      if (skip) {
        return part
      }
      return part.replaceAll(
        // Not inside a path or a longer name: `.work/2026-12-12-w-46-x/notes.md` names a file, not the piece
        /(?<![\w./-])(Q\d+|LAW-\d+|w-\d+(?:-[a-z0-9]+)*)(?![\w./-]*[\w/-])/g,
        (name: string) => {
          const id = /^w-\d+$/.test(name) ? known.pieces.get(Number(name.slice(2))) : name
          return id && known.ids.has(id) ? `<a href="#" data-ref="${escapeHtml(id)}">${name}</a>` : name
        }
      )
    })
    .join('')
}

export type StatusMade = {
  /** When the rows were made, ISO. */
  readonly at: string
  readonly stamp: string
  /** The main checkout, absolute, with `/`. */
  readonly root: string
  /** `owner/name` on GitHub. */
  readonly repo?: string
}

/**
 * The text of `.work/status.data.js`: the rows as the page draws them. Every Markdown value is HTML by now (`md`
 * becomes `html`, a row's `full` too), a paper has its HTML beside its text, and what a text names is a link.
 */
export function statusData(rows: readonly StatusRow[], made: StatusMade): string {
  const markdown = new MarkdownIt({ html: false, linkify: true })
  const known: Known = {
    ids: new Set(
      rows.map((row) => {
        return row.id
      })
    ),
    pieces: new Map(
      rows.flatMap((row) => {
        const number = row.tab === 'now' ? /^w-(\d+)-/.exec(row.id)?.[1] : undefined
        return number ? [[Number(number), row.id] as const] : []
      })
    ),
  }
  const inline = (text: string) => {
    return withReferences(markdown.renderInline(text), known)
  }
  const block = (text: string) => {
    return withReferences(markdown.render(text), known)
  }
  const value = (one: StatusValue) => {
    return 'md' in one ? { html: inline(one.md) } : one
  }
  const line = (one: StatusLine) => {
    return { key: one.key.map(value), value: one.value.map(value) }
  }
  const paper = (one: StatusPaper) => {
    return {
      name: one.name,
      path: one.path,
      text: one.text ?? '',
      html:
        one.text === undefined
          ? '<p class="dim">This file is too large or is not text; open it from its path.</p>'
          : one.name.toLowerCase().endsWith('.md')
            ? block(one.text)
            : `<pre>${escapeHtml(one.text)}</pre>`,
    }
  }
  const pageRows = rows.map((row) => {
    return {
      ...row,
      ...(row.full
        ? { full: { html: /\n/.test(row.full.md.trim()) ? block(row.full.md) : inline(row.full.md) } }
        : {}),
      cells: Object.fromEntries(
        Object.entries(row.cells).map(([id, values]) => {
          return [id, values.map(value)]
        })
      ),
      blocks: row.blocks.map((sections) => {
        return sections.map((section) => {
          return { ...section, lines: section.lines.map(line) }
        })
      }),
      record: row.record.map(line),
      ...(row.dialogs
        ? {
            dialogs: row.dialogs.map((dialog) => {
              return dialog.kind === 'lines'
                ? {
                    ...dialog,
                    groups: dialog.groups.map((group) => {
                      return { ...group, lines: group.lines.map(line) }
                    }),
                  }
                : dialog.kind === 'paper'
                  ? { ...dialog, paper: paper(dialog.paper) }
                  : dialog
            }),
          }
        : {}),
    }
  })
  return `window.statusData = ${jsonForScript({
    rows: pageRows,
    tabs: STATUS_TABS,
    madeAt: made.at,
    stamp: made.stamp,
    root: made.root,
    repo: made.repo ?? '',
    quietMs: QUIET_MS,
  })};\n`
}

/** The shell, `.work/status.html`: the same text every time. Everything it shows comes from the files beside it. */
export function statusPage(): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Work status</title>
<link rel="stylesheet" href="../node_modules/vuetify/dist/vuetify.min.css">
<style>${PAGE_STYLE}</style>
</head>
<body>
<div id="app"><p class="boot">Loading the work status. If this stays, the page could not load Vue and Vuetify from <code>../node_modules/</code> (run <code>yarn install</code> in the main checkout), or <code>status.data.js</code> is not beside it (<code>yarn work views</code> makes it).</p></div>
<noscript><p class="boot">This page needs JavaScript to show its rows.</p></noscript>
${PAGE_TEMPLATES}
<script src="../node_modules/vue/dist/vue.global.prod.js"></script>
<script src="../node_modules/vuetify/dist/vuetify.min.js"></script>
<script src="status.data.js"></script>
<script id="status-logic">${PAGE_LOGIC}</script>
<script id="status-app">${PAGE_APP.replace('__STAMP_VARIABLE__', STAMP_VARIABLE)}</script>
</body>
</html>
`
}

/** The page's functions that need no document, as the text a test runs: they hand themselves out as `globalThis.statusLogic`. */
export const STATUS_PAGE_LOGIC = PAGE_LOGIC

/**
 * The text of `.work/status.stamp.js`, which the page loads again to learn whether its rows are out of date, and when
 * the views were last made (`at`, as `window.statusStampAt`): the rows may be the same for hours while `yarn work
 * watch` makes them again and again, and the page's "made" line goes by this.
 */
export function stampScript(stamp: string, at?: string): string {
  return `window.${STAMP_VARIABLE} = ${jsonForScript(stamp)};\n${at === undefined ? '' : `window.${STAMP_VARIABLE}At = ${jsonForScript(at)};\n`}`
}
