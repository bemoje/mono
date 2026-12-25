/** The keys as the sheet, the hints and the buttons write them: `Ctrl K`, `↓`, `g` `i`, `1` to `9`. */
import type { ActionOf } from './keyTable'
import { KEY_ROWS } from './keyTable'
import type { KeyRow } from './keyTable'
import type { KeyScope } from './keyTable'
import { SEQUENCE_SEPARATOR } from './keyChords'

/** What the sheet draws of a row's keys: a key, or a word between keys. */
export type KeyLabel = { readonly kbd: string } | { readonly text: string }

const KEY_GLYPHS: Readonly<Record<string, string>> = {
  'ArrowDown': '↓',
  'ArrowUp': '↑',
  'ArrowLeft': '←',
  'ArrowRight': '→',
  'Escape': 'Esc',
  ' ': 'Space',
}

/** What the sheet draws of a row's keys, as the frame draws them: `Ctrl K`, `g` `i`, `1` to `9`. */
export function keyLabelsOf(row: KeyRow): KeyLabel[] {
  const labels = row.keys.flatMap((key): KeyLabel[] => {
    return key.chord.split(SEQUENCE_SEPARATOR).map((step) => {
      return { kbd: chordLabel(step) }
    })
  })
  const [first, last] = [labels.at(0), labels.at(-1)]
  return row.range && first && last ? [first, { text: 'to' }, last] : labels
}

/** How a text writes the key of an action of a scope: `y`, `Shift Alt Home`, `g i`; none for no key. */
export function keyLabelOf<Scope extends KeyScope>(scope: Scope, action: ActionOf<Scope>): string {
  return keyCapsOf(scope, action).join(' ')
}

/** The key caps a hint or a button draws for an action of a scope: `Shift Alt Home`, or `g` and `i`; none for no key. */
export function keyCapsOf<Scope extends KeyScope>(scope: Scope, action: ActionOf<Scope>): string[] {
  const rows: readonly KeyRow[] = KEY_ROWS
  const key = rows
    .flatMap((row) => {
      return row.scope === scope ? row.keys : []
    })
    .find((one) => {
      return one.action === action
    })
  return (key?.chord.split(SEQUENCE_SEPARATOR) ?? []).map(chordLabel)
}

function chordLabel(chord: string): string {
  return chord
    .split('+')
    .map((part) => {
      return KEY_GLYPHS[part] ?? part
    })
    .join(' ')
}
