/**
 * Every key of the console, row by row with its words, and the keys of an overlay and a form that its rows already
 * name. `composables/useKeys.ts` acts on this table only, and the keys sheet draws it, so neither can go stale.
 */

/** Where a key acts; `useKeys` tries them in this order, the first in front. */
export const KEY_SCOPES = [
  'overlay',
  'form',
  'answering',
  'needsYou',
  'piece',
  'splitter',
  'list',
  'everywhere',
] as const
export type KeyScope = (typeof KEY_SCOPES)[number]

/**
 * A key and what it does. A chord is `event.key` with its modifiers before it in the order Ctrl, Alt, Shift, Meta:
 * `Ctrl+K`, `Shift+Alt+Home`, `Shift+C`; two chords with a space are a sequence: `g i`.
 */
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

/** The one key that sends anything to the server: Ctrl Enter, in a field too, never on a repeat. */
type SendingKey = {
  readonly chord: 'Ctrl+Enter'
  readonly action: string
  readonly sends: true
  readonly inField: true
}

export type KeyBinding = PlainKey | SendingKey

/** A row of the frame: its keys and its words. A range draws its first and last key: `1 to 9`. */
type KeyRow = {
  readonly scope: KeyScope
  readonly words: string
  readonly keys: readonly KeyBinding[]
  readonly range?: true
}

/** What the sheet draws of a row's keys: a key, or a word between keys. */
export type KeyLabel = { readonly kbd: string } | { readonly text: string }

/** The scopes the frame draws, as its columns and headings: the overlay's and the form's keys are among their rows. */
export const SHEET_COLUMNS = [
  [{ scope: 'everywhere', title: 'Everywhere' }],
  [
    { scope: 'list', title: 'In a list' },
    { scope: 'piece', title: "On a piece's page" },
    { scope: 'splitter', title: "On the pane's border, a stop of Tab" },
  ],
  [
    { scope: 'answering', title: 'Answering, with the question selected' },
    { scope: 'needsYou', title: 'On other things that need you' },
  ],
] as const satisfies readonly (readonly { readonly scope: KeyScope; readonly title: string }[])[]

const DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'] as const
const SEQUENCE_SEPARATOR = ' '
const MODIFIERS = ['Ctrl', 'Alt', 'Shift', 'Meta'] as const
const KEY_GLYPHS: Readonly<Record<string, string>> = {
  'ArrowDown': '↓',
  'ArrowUp': '↑',
  'ArrowLeft': '←',
  'ArrowRight': '→',
  'Escape': 'Esc',
  ' ': 'Space',
}

type BindingOf<Rows extends readonly KeyRow[]> = Rows[number]['keys'][number]
type SendingActionOf<Rows extends readonly KeyRow[]> = Extract<BindingOf<Rows>, { sends: true }>['action']
type PlainActionOf<Rows extends readonly KeyRow[]> = Exclude<BindingOf<Rows>, { sends: true }>['action']
/** An action that a sending key and another key both reach: none may be. */
type SendingClash<Rows extends readonly KeyRow[]> = Extract<PlainActionOf<Rows>, SendingActionOf<Rows>>

/** Each digit, for one action: `1` to `9` choose an option. */
function digitKeys<const Action extends string>(
  action: Action
): { readonly chord: string; readonly action: Action }[] {
  return DIGITS.map((chord) => {
    return { chord, action }
  })
}

function isLetter(key: string): boolean {
  return /^\p{L}$/u.test(key)
}

/** A chord as the table compares it: its modifiers in one order, a letter small (Shift says the case). */
function normalizedChord(chord: string): string {
  return chord
    .split(SEQUENCE_SEPARATOR)
    .map((step) => {
      const parts = step.length > 1 ? step.split('+') : [step]
      const key = parts.at(-1) ?? ''
      const mods = MODIFIERS.filter((mod) => {
        return parts.slice(0, -1).includes(mod)
      })
      return [...mods, isLetter(key) ? key.toLowerCase() : key].join('+')
    })
    .join(SEQUENCE_SEPARATOR)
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

/**
 * The table, refused at load (and by the compiler for a sending key) when: a key that is not Ctrl Enter sends, an
 * action that Ctrl Enter sends is reached by another key, one scope binds a key twice, or a key of a scope the sheet
 * does not draw is drawn by no row.
 */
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

/** Every key, in the frame's order of rows; its words are the frame's. */
export const KEY_ROWS = checkedKeyRows([
  {
    scope: 'everywhere',
    words: 'Search or do: go anywhere, find in papers, record, open a piece',
    keys: [{ chord: 'Ctrl+K', action: 'search', claims: true, inField: true }],
  },
  { scope: 'everywhere', words: 'Inbox', keys: [{ chord: 'g i', action: 'goInbox' }] },
  { scope: 'everywhere', words: 'Activity', keys: [{ chord: 'g a', action: 'goActivity' }] },
  { scope: 'everywhere', words: 'Laws', keys: [{ chord: 'g l', action: 'goLaws' }] },
  {
    scope: 'everywhere',
    words: 'A piece: Ctrl K, showing only pieces',
    keys: [{ chord: 'g p', action: 'goPiece' }],
  },
  {
    scope: 'everywhere',
    words: 'Record an event, on the piece in view',
    keys: [{ chord: 'r', action: 'record' }],
  },
  { scope: 'everywhere', words: 'Open a new piece', keys: [{ chord: 'n', action: 'openPiece' }] },
  { scope: 'everywhere', words: 'These keys', keys: [{ chord: '?', action: 'keys' }] },
  {
    scope: 'everywhere',
    words: "Close what is on top: the palette, a form, the pane's focus",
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
    words: "Open: a piece's page, a paper in the pane",
    keys: [{ chord: 'Enter', action: 'open' }],
  },
  { scope: 'list', words: 'Filter the list as you type', keys: [{ chord: '/', action: 'filter', claims: true }] },
  {
    scope: 'list',
    words: 'Next filter chip: Everything, Needs you, At work, Pieces',
    keys: [{ chord: 'f', action: 'nextChip' }],
  },
  {
    scope: 'list',
    words: "Copy the row's name: Q21, LAW-5, a3f9c21, a path",
    keys: [{ chord: 'y', action: 'copy' }],
  },
  { scope: 'list', words: 'Jump to the next thing that needs you', keys: [{ chord: 'u', action: 'nextNeed' }] },

  { scope: 'piece', words: 'Tasks', keys: [{ chord: 't', action: 'tasks' }] },
  { scope: 'piece', words: 'Story', keys: [{ chord: 's', action: 'story' }] },
  { scope: 'piece', words: 'Its design in the pane', keys: [{ chord: 'd', action: 'design' }] },
  { scope: 'piece', words: 'Its plan in the pane', keys: [{ chord: 'p', action: 'plan' }] },
  {
    scope: 'piece',
    words: 'Close the piece: asks done or given up',
    keys: [{ chord: 'Shift+C', action: 'closePiece' }],
  },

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
    scope: 'needsYou',
    words: 'Something only you can do: Done',
    keys: [{ chord: 'Ctrl+Enter', action: 'done', sends: true, inField: true }],
  },
  {
    scope: 'needsYou',
    words: 'A law in doubt: it still holds (asks first)',
    keys: [{ chord: 'h', action: 'stillHolds' }],
  },
  { scope: 'needsYou', words: 'A law: change it, in the pane', keys: [{ chord: 'c', action: 'change' }] },
  { scope: 'needsYou', words: 'A law: repeal it, asks why', keys: [{ chord: 'Shift+R', action: 'repeal' }] },
  { scope: 'needsYou', words: 'On Laws: make a law', keys: [{ chord: 'm', action: 'makeLaw' }] },
  {
    scope: 'needsYou',
    words: 'Something put off: done, dropped',
    keys: [
      { chord: 'Shift+D', action: 'putOffDone' },
      { chord: 'Shift+X', action: 'putOffDropped' },
    ],
  },

  // An overlay (the keys, Search or do, Open a piece): the rows of Esc, ?, the arrows, Enter and Tab draw them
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
  {
    scope: 'overlay',
    words: 'Send it (Open a piece)',
    keys: [{ chord: 'Ctrl+Enter', action: 'send', sends: true, inField: true }],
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

/** Whether a sequence of the table begins with this chord: `g`. */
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

/** Joins a sequence's steps: `g` and `i` make `g i`. */
export function joinSequence(first: string, second: string): string {
  return `${first}${SEQUENCE_SEPARATOR}${second}`
}

/**
 * The chord of a press, as the table writes it. Ctrl, Alt and Meta count exactly, so the browser's Ctrl+L or
 * Alt+Left match no key of the table. A letter counts small with Shift as it is held, so Caps Lock and Ctrl (Ctrl K
 * gives `k`) change nothing. Shift does not count for a sign: `?` or `/` is made with Shift on one keyboard and
 * without on another. AltGr, which Windows reports as Ctrl and Alt, is no modifier: `[` on a Danish keyboard is AltGr 8.
 */
export function chordOf(event: KeyboardEvent): string {
  const isAltGr = event.getModifierState('AltGraph')
  const key = event.key
  const isSign = [...key].length === 1 && !isLetter(key)
  const held = {
    Ctrl: event.ctrlKey && !isAltGr,
    Alt: event.altKey && !isAltGr,
    Shift: event.shiftKey && !isSign,
    Meta: event.metaKey,
  }
  const mods = MODIFIERS.filter((mod) => {
    return held[mod]
  })
  const name = isLetter(key) ? key.toLowerCase() : key
  return [...mods, key === ' ' ? 'Space' : name].join('+')
}

function chordLabel(chord: string): string {
  return chord
    .split('+')
    .map((part) => {
      return KEY_GLYPHS[part] ?? part
    })
    .join(' ')
}

/** What the sheet draws of a row's keys, as the frame draws them: `Ctrl K`, `g` `i`, `1` to `9`. */
export function keyLabelsOf(row: KeyTableRow): KeyLabel[] {
  const labels = row.keys.flatMap((key): KeyLabel[] => {
    return key.chord.split(SEQUENCE_SEPARATOR).map((step) => {
      return { kbd: chordLabel(step) }
    })
  })
  const [first, last] = [labels.at(0), labels.at(-1)]
  return 'range' in row && first && last ? [first, { text: 'to' }, last] : labels
}
