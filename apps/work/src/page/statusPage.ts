/**
 * The rows of the site: what a row is, the tabs they stand on, and the rows as the site is
 * given them.
 *
 * A row is given typed values, never strings to guess from: a link, a time, a path each say what they are. Markdown is
 * made into HTML here, on the server, with raw HTML off, never in the browser.
 */
import MarkdownIt from 'markdown-it'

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
  /** Its size; none when it is not there. */
  readonly bytes?: number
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

export type RowActs = {
  /** The id of the open thing that "Done" or "Drop" settles. */
  readonly settle?: string
  /** The handle of the open piece that "Close" closes. */
  readonly close?: string
  /** The number of the standing law that "Change" and "Repeal" are of. */
  readonly law?: number
  /** What an open proposal of a law says: a "yes" opens the form that makes it so. */
  readonly proposal?: {
    readonly change: 'new' | 'change' | 'repeal'
    readonly law?: number
    readonly text: string
  }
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
  /** What the owner can do to it on the site, besides answering. */
  readonly acts?: RowActs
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
export const QUIET_MS = 30 * 60 * 1000

function escapeHtml(text: string): string {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
}

/** What a reference in a text may name: the rows there are, and the pieces of work by their number. */
type Known = {
  readonly ids: ReadonlySet<string>
  /** A piece's row by its number. */
  readonly pieces: ReadonlyMap<number, string>
}

/** `text` with what it names made into links that jump to that row (`data-ref`): `Q12`, `LAW-3`, a piece's handle and `w-7`. */
function withReferencesInText(text: string, known: Known): string {
  // Not inside a path or a longer name: `.work/2026-12-12-w-46-x/notes.md` names a file, not the piece
  return text.replaceAll(/(?<![\w./-])(Q\d+|LAW-\d+|w-\d+(?:-[a-z0-9]+)*)(?![\w./-]*[\w/-])/g, (name: string) => {
    const id = /^w-\d+$/.test(name) ? known.pieces.get(Number(name.slice('w-'.length))) : name
    return id && known.ids.has(id) ? `<a href="#" data-ref="${escapeHtml(id)}">${name}</a>` : name
  })
}

/**
 * `html` with what its text names made into links to their rows. Only in text: never inside a tag, a link or code.
 *
 * @public For statusPage.test.ts, now an `it.todo` (body in 5720df5b). Take the tag out when that test is back.
 */
export function withReferences(html: string, known: Known): string {
  let depthInLinkOrCode = 0
  return html
    .split(/(<[^>]*>)/)
    .map((part) => {
      if (/^<(a|code|pre)\b/i.test(part)) {
        depthInLinkOrCode += 1
      } else if (/^<\/(a|code|pre)>/i.test(part) && depthInLinkOrCode > 0) {
        depthInLinkOrCode -= 1
      }
      const isText = !part.startsWith('<') && depthInLinkOrCode === 0
      return isText ? withReferencesInText(part, known) : part
    })
    .join('')
}

/** A value as the site is given it: Markdown is HTML by now. */
export type SiteValue = Exclude<StatusValue, { readonly md: string }> | { readonly html: string }
export type SiteLine = { readonly key: readonly SiteValue[]; readonly value: readonly SiteValue[] }
export type SiteSection = Omit<StatusSection, 'lines'> & { readonly lines: readonly SiteLine[] }
/** A paper with its text as HTML: Markdown made, any other text in a `pre`. */
export type SitePaper = {
  readonly name: string
  readonly path: string
  readonly text: string
  readonly html: string
}
export type SiteDialog =
  | (Omit<Extract<StatusDialog, { kind: 'lines' }>, 'groups'> & {
      readonly groups: readonly { readonly label?: string; readonly lines: readonly SiteLine[] }[]
    })
  | (Omit<Extract<StatusDialog, { kind: 'paper' }>, 'paper'> & { readonly paper: SitePaper })
  | Extract<StatusDialog, { kind: 'files' }>
export type SiteRow = Omit<StatusRow, 'full' | 'cells' | 'blocks' | 'record' | 'dialogs'> & {
  readonly full?: { readonly html: string }
  readonly cells: Readonly<Record<string, readonly SiteValue[]>>
  readonly blocks: readonly (readonly SiteSection[])[]
  readonly record: readonly SiteLine[]
  readonly dialogs?: readonly SiteDialog[]
}

/**
 * The rows as the site draws them: every Markdown value is HTML (`md` becomes `html`, a row's `full` too), a paper has
 * its HTML beside its text, and what a text names is a link to its row.
 */
export function rowsForSite(rows: readonly StatusRow[]): SiteRow[] {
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
  const value = (one: StatusValue): SiteValue => {
    return 'md' in one ? { html: inline(one.md) } : one
  }
  const line = (one: StatusLine): SiteLine => {
    return { key: one.key.map(value), value: one.value.map(value) }
  }
  const paperHtml = (one: StatusPaper): string => {
    if (one.text === undefined) {
      return '<p class="dim">This file is too large, is not text, or is not one whose text is shown; open it from its path.</p>'
    }
    return one.name.toLowerCase().endsWith('.md') ? block(one.text) : `<pre>${escapeHtml(one.text)}</pre>`
  }
  const dialog = (one: StatusDialog): SiteDialog => {
    if (one.kind === 'lines') {
      const groups = one.groups.map((group) => {
        return { ...group, lines: group.lines.map(line) }
      })
      return { ...one, groups }
    }
    if (one.kind === 'paper') {
      const { paper } = one
      return {
        ...one,
        paper: { name: paper.name, path: paper.path, text: paper.text ?? '', html: paperHtml(paper) },
      }
    }
    return one
  }
  return rows.map((row): SiteRow => {
    const { full, dialogs, ...rest } = row
    const isOfSeveralLines = full !== undefined && /\n/.test(full.md.trim())
    return {
      ...rest,
      ...(full ? { full: { html: isOfSeveralLines ? block(full.md) : inline(full.md) } } : {}),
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
      ...(dialogs ? { dialogs: dialogs.map(dialog) } : {}),
    }
  })
}
