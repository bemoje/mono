/**
 * A chord, as the table of keys writes it: `event.key` with its modifiers before it in the order Ctrl, Alt, Shift,
 * Meta (`Ctrl+K`, `Shift+Alt+Home`, `Shift+C`); two chords with a space are a sequence: `g i`.
 */

/** What parts the chords of a sequence. */
export const SEQUENCE_SEPARATOR = ' '
const MODIFIERS = ['Ctrl', 'Alt', 'Shift', 'Meta'] as const

/** A chord as the table compares it: its modifiers in one order, a letter small (Shift says the case). */
export function normalizedChord(chord: string): string {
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

function isLetter(key: string): boolean {
  return /^\p{L}$/u.test(key)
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
