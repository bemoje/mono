import type { WrittenEvent } from '../events/writtenEvent'
import { findQuestion } from '../events/questions'
import { namedBy } from '../works/workOrTask'
import { questionNumberOfName } from '../events/questions'
import { worksOf } from '../works/works'

const WAIT_KINDS = ['gate', 'agent', 'answer', 'landed'] as const
type WaitKind = (typeof WAIT_KINDS)[number]

/** In place of a work: the main checkout, and the agents of no work at all. */
export const DEV_NAME = 'dev'

/** What a wait is for: a work by its handle, the main checkout, or a question by its name. */
export type WaitTarget = { readonly kind: WaitKind; readonly name: string }

/** A target as it is said and recorded: `gate w-1-laws`. */
export function waitTargetText({ kind, name }: WaitTarget): string {
  return `${kind} ${name}`
}

/**
 * The target that the words of a `yarn work wait` name.
 *
 * @throws When the kind is none, no question has the number, or the word names no work or several.
 */
export function waitTargetNamed(
  words: { readonly what: string; readonly name: string },
  events: readonly WrittenEvent[]
): WaitTarget {
  const kind = WAIT_KINDS.find((one) => {
    return one === words.what
  })
  if (!kind) {
    throw new Error(`"${words.what}" is not one of ${WAIT_KINDS.join(', ')}`)
  }
  if (kind === 'answer') {
    return { kind, name: questionNameOf(words.name, events) }
  }
  const isDev = words.name.toLowerCase() === DEV_NAME && kind !== 'landed'
  return { kind, name: isDev ? DEV_NAME : workHandleOf(words.name, events) }
}

/** The target that the words name; none for words that name nothing: their command fails at once. */
export function knownWaitTarget(
  words: { readonly what: string; readonly name: string },
  events: readonly WrittenEvent[]
): WaitTarget | undefined {
  try {
    return waitTargetNamed(words, events)
  } catch {
    return undefined
  }
}

function questionNameOf(word: string, events: readonly WrittenEvent[]): string {
  const number = questionNumberOfName(word)
  if (number === undefined || !findQuestion(events, number)) {
    throw new Error(`no question is named ${word}: a question is named by its number, as Q12`)
  }
  return `Q${number}`
}

// Of those a word names, the open ones go before the closed
function workHandleOf(word: string, events: readonly WrittenEvent[]): string {
  const named = namedBy(worksOf(events), word)
  const open = named.filter((work) => {
    return !work.closed
  })
  const [only, ...others] = open.length > 0 ? open : named
  if (!only || others.length > 0) {
    const names = [only, ...others].flatMap((work) => {
      return work ? [work.handle] : []
    })
    throw new Error(
      names.length > 0 ? `"${word}" names ${names.length}: ${names.join(', ')}` : `no work is named ${word}`
    )
  }
  return only.handle
}
