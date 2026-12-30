import { INBOX_CHIPS } from './inboxRows'
import { SEQUENCE_SEPARATOR } from './keyChords'
import { normalizedChord } from './keyChords'

/** Where a key acts; the scopes are tried in this order, the first in front. */
export const KEY_SCOPES = [
  'overlay',
  'form',
  'answering',
  'selectedThing',
  'work',
  'report',
  'splitter',
  'list',
  'everywhere',
] as const
export type KeyScope = (typeof KEY_SCOPES)[number]

// A key and what it does: its chord is written as in `Ctrl+K`.
type PlainKey = {
  readonly chord: string
  readonly action: string
  readonly sends?: never
  /** Acts on a held key's repeats too: it only moves. */
  readonly repeats?: true
  /** Acts while a field has the focus: Esc, Ctrl K (it types nothing), and the palette's own keys. */
  readonly inField?: true
  /** Never reaches the browser from the page, even with no handler: the browser has a meaning for it. */
  readonly claims?: true
  /** The browser's own: drawn in the sheet, never acted on. */
  readonly native?: true
}

// The one key that sends anything to the server: Ctrl Enter, in a field too,
// never on a repeat.
type SendingKey = {
  readonly chord: 'Ctrl+Enter'
  readonly action: string
  readonly sends: true
  readonly inField: true
}

export type KeyBinding = PlainKey | SendingKey

/** A row of the frame: its keys and its words. A range draws its first and last key: `1 to 9`. */
export type KeyRow = {
  readonly scope: KeyScope
  readonly words: string
  readonly keys: readonly KeyBinding[]
  readonly range?: true
}

/** The scopes the frame draws, as its columns and headings: the overlay's and the form's keys are among their rows. */
export const SHEET_COLUMNS = [
  [{ scope: 'everywhere', title: 'Everywhere' }],
  [
    { scope: 'list', title: 'In a list' },
    { scope: 'work', title: 'On a work or a task, in Works and Tasks' },
    { scope: 'splitter', title: "On the pane's border, a stop of Tab" },
  ],
  [
    { scope: 'answering', title: 'Answering, with the question selected' },
    { scope: 'selectedThing', title: 'On other things that need you' },
    { scope: 'report', title: 'On Reports' },
  ],
] as const satisfies readonly (readonly { readonly scope: KeyScope; readonly title: string }[])[]

/** The keys that choose by number: an option, a kind of event. */
export const DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'] as const

type BindingOf<Rows extends readonly KeyRow[]> = Rows[number]['keys'][number]
type SendingActionOf<Rows extends readonly KeyRow[]> = Extract<BindingOf<Rows>, { sends: true }>['action']
type PlainActionOf<Rows extends readonly KeyRow[]> = Exclude<BindingOf<Rows>, { sends: true }>['action']
// An action that a sending key and another key both reach: none may be.
type SendingClash<Rows extends readonly KeyRow[]> = Extract<PlainActionOf<Rows>, SendingActionOf<Rows>>

// Each digit, for one action: `1` to `9` choose an option.
function digitKeys<const Action extends string>(
  action: Action
): { readonly chord: string; readonly action: Action }[] {
  return DIGITS.map((chord) => {
    return { chord, action }
  })
}

function drawnChords(rows: readonly KeyRow[]): Set<string> {
  const drawn = rows.filter((row) => {
    return SHEET_COLUMNS.flat().some((group) => {
      return group.scope === row.scope
    })
  })
  return new Set(
    drawn.flatMap((row) => {
      return row.keys.map((key) => {
        return normalizedChord(key.chord)
      })
    })
  )
}

function refuseKeyTable(why: string): never {
  throw new Error(`The table of keys: ${why}`)
}

// The table, refused at load (and by the compiler for a sending key) when: a
// key that is not Ctrl Enter sends, an action that Ctrl Enter sends is reached
// by another key, one scope binds a key twice, or a key of a scope the sheet
// does not draw is drawn by no row.
function checkedKeyRows<const Rows extends readonly KeyRow[]>(
  rows: Rows,
  ..._: [SendingClash<Rows>] extends [never]
    ? []
    : [refused: 'a key that is not Ctrl Enter reaches', SendingClash<Rows>]
): Rows {
  const keys = rows.flatMap((row) => {
    return row.keys.map((key) => {
      return { scope: row.scope, ...key, chord: normalizedChord(key.chord) }
    })
  })
  const sending = new Set(
    keys
      .filter((key) => {
        return key.sends
      })
      .map((key) => {
        return key.action
      })
  )
  const seen = new Set<string>()
  const drawn = drawnChords(rows)
  for (const key of keys) {
    if (key.sends ? key.chord !== 'Ctrl+Enter' : sending.has(key.action)) {
      refuseKeyTable(`${key.action} is sent by a key that is not Ctrl Enter`)
    }
    if (seen.has(`${key.scope} ${key.chord}`)) {
      refuseKeyTable(`${key.chord} is bound twice in ${key.scope}`)
    }
    seen.add(`${key.scope} ${key.chord}`)
    if (!drawn.has(key.chord)) {
      refuseKeyTable(`${key.chord} of ${key.scope} is in no row of the sheet`)
    }
  }
  return rows
}

/**
 * Every key of the console, in the frame's order of rows; its words are the frame's. The keyboard acts on this
 * table only and the keys sheet draws it, so neither can go stale.
 */
export const KEY_ROWS = checkedKeyRows([
  {
    scope: 'everywhere',
    words: 'Search or do: go anywhere, find in papers, record, open a work or a task',
    keys: [{ chord: 'Ctrl+K', action: 'search', claims: true, inField: true }],
  },
  { scope: 'everywhere', words: 'Inbox', keys: [{ chord: 'g i', action: 'goInbox' }] },
  { scope: 'everywhere', words: 'Tasks', keys: [{ chord: 'g t', action: 'goTasks' }] },
  { scope: 'everywhere', words: 'Works', keys: [{ chord: 'g o', action: 'goWorks' }] },
  { scope: 'everywhere', words: 'Activity', keys: [{ chord: 'g a', action: 'goActivity' }] },
  { scope: 'everywhere', words: 'Laws', keys: [{ chord: 'g l', action: 'goLaws' }] },
  { scope: 'everywhere', words: 'Reports', keys: [{ chord: 'g r', action: 'goReports' }] },
  {
    scope: 'everywhere',
    words: 'A work: Ctrl K, showing only works',
    keys: [{ chord: 'g w', action: 'goWork' }],
  },
  {
    scope: 'everywhere',
    words: 'Record an event, on the work or task in view',
    keys: [{ chord: 'r', action: 'record' }],
  },
  {
    scope: 'everywhere',
    words: 'Watch gate log: the newest, live while open',
    keys: [{ chord: 'g g', action: 'watchGateLog' }],
  },
  { scope: 'everywhere', words: 'These keys', keys: [{ chord: '?', action: 'keys' }] },
  {
    scope: 'everywhere',
    words: "Close what is on top: the palette, a form, a row in the pane, the pane's focus",
    keys: [{ chord: 'Escape', action: 'close', inField: true }],
  },
  {
    scope: 'everywhere',
    words: 'Start clean: see the note below',
    keys: [{ chord: 'Shift+Alt+Home', action: 'reset' }],
  },

  {
    scope: 'list',
    words: 'Next, previous row; the pane follows',
    keys: [
      { chord: 'j', action: 'next', repeats: true },
      { chord: 'k', action: 'previous', repeats: true },
      { chord: 'ArrowDown', action: 'next', repeats: true },
      { chord: 'ArrowUp', action: 'previous', repeats: true },
    ],
  },
  {
    scope: 'list',
    words: 'Previous, next group',
    keys: [
      { chord: '[', action: 'previousGroup', repeats: true },
      { chord: ']', action: 'nextGroup', repeats: true },
    ],
  },
  { scope: 'list', words: 'Into the pane, and back', keys: [{ chord: 'Tab', action: 'tab', native: true }] },
  {
    scope: 'list',
    words: "Open: a work's or task's lists in the pane, the row there in the whole pane",
    keys: [{ chord: 'Enter', action: 'open' }],
  },
  { scope: 'list', words: 'Filter the list as you type', keys: [{ chord: '/', action: 'filter', claims: true }] },
  {
    scope: 'list',
    words: `Next filter chip: ${INBOX_CHIPS.map(({ label }) => {
      return label
    }).join(', ')}`,
    keys: [{ chord: 'f', action: 'nextChip' }],
  },
  {
    scope: 'list',
    words: "Copy the row's name: Q21, LAW-5, a3f9c21, a path",
    keys: [{ chord: 'y', action: 'copy' }],
  },
  { scope: 'list', words: 'Jump to the next thing that needs you', keys: [{ chord: 'u', action: 'nextNeed' }] },
  {
    scope: 'list',
    words: "Open an agent's work or task: its row in Works or Tasks",
    keys: [{ chord: 'o', action: 'openWork' }],
  },

  { scope: 'work', words: 'Its subtasks in the pane, of a work', keys: [{ chord: 't', action: 'subtasks' }] },
  { scope: 'work', words: 'Its story in the pane', keys: [{ chord: 's', action: 'story' }] },
  { scope: 'work', words: 'Its spec in the pane, of a work', keys: [{ chord: 'e', action: 'spec' }] },
  { scope: 'work', words: 'Its design in the pane, of a work', keys: [{ chord: 'd', action: 'design' }] },
  { scope: 'work', words: 'Its plan in the pane, of a work', keys: [{ chord: 'p', action: 'plan' }] },
  {
    scope: 'work',
    words: "Back one step: from a row to the pane's lists, from them to the list",
    keys: [{ chord: 'Escape', action: 'back' }],
  },
  {
    scope: 'work',
    words: 'Close the work or task: asks done or given up',
    keys: [{ chord: 'Shift+C', action: 'closeWork' }],
  },
  {
    scope: 'work',
    words: 'Hold the work or task until later: asks until what',
    keys: [{ chord: 'Shift+H', action: 'hold' }],
  },
  {
    scope: 'work',
    words: 'Start what is held or queued: asks Claude to',
    keys: [{ chord: 'Shift+S', action: 'start' }],
  },

  {
    scope: 'report',
    words: 'Make this report again; a slow one, make it',
    keys: [{ chord: 'm', action: 'makeReport' }],
  },
  { scope: 'report', words: 'Make all again', keys: [{ chord: 'Shift+M', action: 'makeAll' }] },
  { scope: 'report', words: 'An asked report: type its input', keys: [{ chord: 'i', action: 'askInput' }] },

  {
    scope: 'splitter',
    words: 'Widen, narrow the pane; a double click puts it back',
    keys: [
      { chord: 'ArrowLeft', action: 'wider', repeats: true },
      { chord: 'ArrowRight', action: 'narrower', repeats: true },
    ],
  },
  {
    scope: 'splitter',
    words: 'The narrowest, the widest',
    keys: [
      { chord: 'Home', action: 'narrowest' },
      { chord: 'End', action: 'widest' },
    ],
  },

  {
    scope: 'answering',
    words: 'Choose that option; nothing is sent yet',
    keys: digitKeys('choose'),
    range: true,
  },
  {
    scope: 'answering',
    words: 'Write in your own words, with or without an option',
    keys: [{ chord: 'w', action: 'words' }],
  },
  {
    scope: 'answering',
    words: 'Answer: the only key that sends',
    keys: [{ chord: 'Ctrl+Enter', action: 'answer', sends: true, inField: true }],
  },
  { scope: 'answering', words: 'Later: leaves it open, moves on', keys: [{ chord: 'l', action: 'later' }] },
  {
    scope: 'answering',
    words: 'Unchoose; the draft stays',
    keys: [{ chord: 'Escape', action: 'unchoose', inField: true }],
  },

  {
    scope: 'selectedThing',
    words: 'Something only you can do: Done',
    keys: [{ chord: 'Ctrl+Enter', action: 'done', sends: true, inField: true }],
  },
  {
    scope: 'selectedThing',
    words: 'A law in doubt: it still holds (asks first)',
    keys: [{ chord: 'h', action: 'stillHolds' }],
  },
  { scope: 'selectedThing', words: 'A law: change it, in the pane', keys: [{ chord: 'c', action: 'change' }] },
  { scope: 'selectedThing', words: 'A law: repeal it, asks why', keys: [{ chord: 'Shift+R', action: 'repeal' }] },
  { scope: 'selectedThing', words: 'On Laws: make a law', keys: [{ chord: 'm', action: 'makeLaw' }] },
  {
    scope: 'selectedThing',
    words: 'Something left open: done, dropped, start as a task, start as a work',
    keys: [
      { chord: 'Shift+D', action: 'leftOpenDone' },
      { chord: 'Shift+X', action: 'leftOpenDropped' },
      { chord: 'Shift+T', action: 'leftOpenTask' },
      { chord: 'Shift+W', action: 'leftOpenWork' },
    ],
  },

  // An overlay (the keys, Search or do): the rows of Esc, ?, the arrows, Enter
  // and Tab draw them
  {
    scope: 'overlay',
    words: 'Close it',
    keys: [
      { chord: 'Escape', action: 'close', inField: true },
      { chord: '?', action: 'close' },
    ],
  },
  {
    scope: 'overlay',
    words: 'Next, previous; open; narrow the kind',
    keys: [
      { chord: 'ArrowDown', action: 'next', repeats: true, inField: true },
      { chord: 'ArrowUp', action: 'previous', repeats: true, inField: true },
      { chord: 'Enter', action: 'open', inField: true },
      { chord: 'Tab', action: 'narrow', inField: true },
    ],
  },

  // A form in the pane (record, a law): the rows of Answering draw them
  {
    scope: 'form',
    words: 'Send it',
    keys: [{ chord: 'Ctrl+Enter', action: 'send', sends: true, inField: true }],
  },
  {
    scope: 'form',
    words: 'Close it; the draft stays',
    keys: [{ chord: 'Escape', action: 'close', inField: true }],
  },
  { scope: 'form', words: 'Choose a kind', keys: digitKeys('pick'), range: true },
])

export type KeyTableRow = (typeof KEY_ROWS)[number]
/** The actions of a scope, by name: what a component of that scope may handle. */
export type ActionOf<Scope extends KeyScope> = Extract<KeyTableRow, { scope: Scope }>['keys'][number]['action']

/** A key of the table, with its scope and its chord as the table compares it. */
export type ScopedKey = Omit<PlainKey, 'sends'> & { readonly scope: KeyScope; readonly sends?: true }

/** Every key of the table by its chord. */
export const KEYS_BY_CHORD: ReadonlyMap<string, readonly ScopedKey[]> = Map.groupBy(
  KEY_ROWS.flatMap((row) => {
    return row.keys.map((key): ScopedKey => {
      return { ...key, scope: row.scope, chord: normalizedChord(key.chord) }
    })
  }),
  (key) => {
    return key.chord
  }
)

/** Whether a sequence of the table begins with this chord. */
export function beginsSequence(chord: string): boolean {
  return [...KEYS_BY_CHORD.keys()].some((each) => {
    return each.startsWith(`${chord}${SEQUENCE_SEPARATOR}`)
  })
}

/** The keys of the table that a sequence begun with `first` may end in. */
export function sequenceEndsFrom(first: string): ScopedKey[] {
  return [...KEYS_BY_CHORD.entries()]
    .filter(([chord]) => {
      return chord.startsWith(`${first}${SEQUENCE_SEPARATOR}`)
    })
    .flatMap(([, keys]) => {
      return keys
    })
}
