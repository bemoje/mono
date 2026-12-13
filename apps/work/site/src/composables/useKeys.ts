/**
 * The one owner of the console's keyboard: one `keydown` listener on the window acts on the table of
 * `utils/keyTable.ts`, and a component handles the actions of its scope by name with `useKeys`. No component listens
 * for a key of the table itself.
 *
 * Which scope has a press:
 * - An open overlay is the only scope: the page behind it is inert. Otherwise the scopes are tried in the order of
 *   `KEY_SCOPES`, the first in front: form, answering, selectedThing, piece, splitter, list, everywhere.
 * - In a field only the keys marked `inField` are tried; on a held key's repeat only those that move.
 * - The first handler that does not return `false` acts, and the press ends there, its default prevented. When none
 *   acts, the browser has it, but for a key the console claims (Ctrl K, `/`) outside a field, and Ctrl K in one.
 */
import type { ActionOf } from '../utils/keyTable'
import { KEYS_BY_CHORD } from '../utils/keyTable'
import { KEY_SCOPES } from '../utils/keyTable'
import type { KeyScope } from '../utils/keyTable'
import type { ScopedKey } from '../utils/keyTable'
import { beginsSequence } from '../utils/keyTable'
import { chordOf } from '../utils/keyChords'
import { onBeforeUnmount } from 'vue'
import { onMounted } from 'vue'
import { joinSequence } from '../utils/keyChords'
import { sequenceEndsFrom } from '../utils/keyTable'

/** A sequence (`g i`) not ended within this long is over. */
const SEQUENCE_MS = 1000
/** Keys that are no key of their own: a modifier alone, a dead key, an IME's. */
const NOT_KEYS = new Set([
  'Control',
  'Alt',
  'AltGraph',
  'Shift',
  'Meta',
  'CapsLock',
  'Dead',
  'Process',
  'Unidentified',
])
const BUTTON_INPUTS = new Set(['button', 'submit', 'reset', 'image'])
/** A native control that Enter and Space press. */
const CONTROLS = 'button, a[href], summary, [role="button"], [role="link"]'

type Handler = (chord: string) => unknown
/** What a component of a scope does for its actions, by name; `false` from one declines the press. */
export type KeyHandlers<Scope extends KeyScope> = { readonly [Action in ActionOf<Scope>]?: Handler }

type Registration = {
  readonly scope: KeyScope
  readonly handlers: Readonly<Partial<Record<string, Handler>>>
  readonly isOn: () => boolean
}

/** Where the focus is: a field types, a control is pressed by Enter and Space, the page is the console's. */
type Focus = 'field' | 'control' | 'page'

const registrations: Registration[] = []
let pendingSequenceStart = ''
let pendingTimer: ReturnType<typeof setTimeout> | undefined

function focusKindOf(target: EventTarget | null): Focus {
  if (!(target instanceof HTMLElement)) {
    return 'page'
  }
  if (target.isContentEditable || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement) {
    return 'field'
  }
  if (target instanceof HTMLInputElement) {
    return BUTTON_INPUTS.has(target.type) ? 'control' : 'field'
  }
  return target.matches(CONTROLS) ? 'control' : 'page'
}

/** The registrations that may have a press, front first: an open overlay hides every other. */
function reachableRegistrations(): Registration[] {
  const on = registrations.filter((registration) => {
    return registration.isOn()
  })
  const hasOverlay = on.some((registration) => {
    return registration.scope === 'overlay'
  })
  return on.filter((registration) => {
    return !hasOverlay || registration.scope === 'overlay'
  })
}

/** The handler of a key's action: the newest registration of its scope that has one. */
function handlerOf(key: ScopedKey, front: readonly Registration[]): Handler | undefined {
  return front.findLast((registration) => {
    return registration.scope === key.scope && registration.handlers[key.action]
  })?.handlers[key.action]
}

function isUsable(key: ScopedKey, event: KeyboardEvent, focus: Focus): boolean {
  return !key.native && (focus !== 'field' || Boolean(key.inField)) && (!event.repeat || Boolean(key.repeats))
}

/** Gives a chord to the first scope whose handler acts on it. */
function actOnChord(chord: string, event: KeyboardEvent, focus: Focus): boolean {
  const keys = KEYS_BY_CHORD.get(chord) ?? []
  const front = reachableRegistrations()
  for (const scope of KEY_SCOPES) {
    for (const key of keys) {
      const handler = key.scope === scope && isUsable(key, event, focus) ? handlerOf(key, front) : undefined
      if (handler && handler(chord) !== false) {
        event.preventDefault()
        return true
      }
    }
  }
  return false
}

function endSequence(): void {
  pendingSequenceStart = ''
  clearTimeout(pendingTimer)
}

/** A sequence begins only where one of its ends has a handler: `g` alone does nothing behind an overlay. */
function beginSequence(chord: string, event: KeyboardEvent, focus: Focus): boolean {
  const front = reachableRegistrations()
  const canEnd =
    beginsSequence(chord) &&
    sequenceEndsFrom(chord).some((key) => {
      return isUsable(key, event, focus) && handlerOf(key, front)
    })
  if (canEnd) {
    pendingSequenceStart = chord
    pendingTimer = setTimeout(endSequence, SEQUENCE_MS)
    event.preventDefault()
  }
  return canEnd
}

/** Whether the browser's meaning of a chord is the console's to refuse here: in a field only for a key that types nothing. */
function isClaimed(chord: string, focus: Focus): boolean {
  return (KEYS_BY_CHORD.get(chord) ?? []).some((key) => {
    return key.claims && (focus !== 'field' || key.inField)
  })
}

function onKeydown(event: KeyboardEvent): void {
  if (event.isComposing || event.defaultPrevented || NOT_KEYS.has(event.key)) {
    return
  }
  const focus = focusKindOf(event.target)
  const chord = chordOf(event)
  const first = pendingSequenceStart
  endSequence()
  if (focus === 'control' && (chord === 'Enter' || chord === 'Space')) {
    return
  }
  // The second key of a pair that is no sequence is a press of its own: it is never swallowed
  if (first && actOnChord(joinSequence(first, chord), event, focus)) {
    return
  }
  if (
    actOnChord(chord, event, focus) ||
    (focus !== 'field' && !event.repeat && beginSequence(chord, event, focus))
  ) {
    return
  }
  if (isClaimed(chord, focus)) {
    event.preventDefault()
  }
}

/** Listens to the keyboard, until the returned function is called. */
export function listenToKeys(): () => void {
  window.addEventListener('keydown', onKeydown)
  window.addEventListener('blur', endSequence)
  return () => {
    window.removeEventListener('keydown', onKeydown)
    window.removeEventListener('blur', endSequence)
    endSequence()
  }
}

/**
 * Handles the actions of `scope` while the component is mounted and `isOn` holds: an answer pane only while a
 * question is selected. A key with no handler where it is pressed does nothing.
 */
export function useKeys<Scope extends KeyScope>(
  scope: Scope,
  handlers: KeyHandlers<Scope>,
  isOn: () => boolean = () => {
    return true
  }
): void {
  const registration: Registration = { scope, handlers, isOn }
  onMounted(() => {
    registrations.push(registration)
  })
  onBeforeUnmount(() => {
    // None when the component is unmounted before it mounted: splice(-1) would remove another's
    const index = registrations.indexOf(registration)
    if (index !== -1) {
      registrations.splice(index, 1)
    }
  })
}
