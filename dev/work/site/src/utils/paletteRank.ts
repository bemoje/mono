/**
 * Which items Search or do shows for what was typed, and in what order, and where in a text the words stand. Pure,
 * and plain: the query is never made into a pattern, it is cut into words and each is looked for as text, small.
 */
import type { PaletteItem } from './paletteItems'
import type { PaletteKind } from './paletteItems'

/** The work or task in view: its short name `w-14`, `t-3`, or none. */
export type PaletteView = { readonly work: string }

/** A part of a text, and whether it is where a word was found. */
export type MarkedPart = { readonly text: string; readonly isMatch: boolean }

const QUERY_WORDS_MAX = 8
const TIER_EXACT = 0
const TIER_STARTS = 1
const TIER_INSIDE = 2
const TIER_ANY = 3
const KIND_ORDER: Readonly<Record<PaletteKind, number>> = {
  work: 0,
  task: 1,
  question: 2,
  law: 3,
  event: 4,
  paper: 5,
  file: 6,
  do: 7,
}
/** With nothing typed only what is open of these kinds is offered. */
const KINDS_OFFERED_WITH_NO_QUERY = new Set<PaletteKind>(['work', 'task', 'question'])

/** The words of a query: small, apart by white space, the first eight. */
export function queryWords(query: string): string[] {
  return [...new Set(query.toLowerCase().split(/\s+/).filter(Boolean))].slice(0, QUERY_WORDS_MAX)
}

function isWordStart(text: string, at: number): boolean {
  return at === 0 || !/[\p{L}\p{N}]/u.test(text.charAt(at - 1))
}

/** How a word stands in a small text: at the start of a word, inside one, or not in it. */
function tierOfWord(text: string, word: string): number | undefined {
  let at = text.indexOf(word)
  if (at === -1) {
    return undefined
  }
  while (at !== -1) {
    if (isWordStart(text, at)) {
      return TIER_STARTS
    }
    at = text.indexOf(word, at + 1)
  }
  return TIER_INSIDE
}

/** How well an item answers the words: the worst of its words, and none when one is nowhere in it. */
function tierOfItem(item: PaletteItem, words: readonly string[]): number | undefined {
  if (words.length === 1 && item.names.includes(words[0] ?? '')) {
    return TIER_EXACT
  }
  const text = `${item.label} ${item.text} ${item.note} ${item.work}`.toLowerCase()
  let worst = words.length === 0 ? TIER_ANY : TIER_EXACT
  for (const word of words) {
    const tier = tierOfWord(text, word)
    if (tier === undefined) {
      return undefined
    }
    worst = Math.max(worst, tier)
  }
  return worst
}

/**
 * The items that hold every word of the query, in this order, and for a tie in the order they came in (the sort is
 * stable): first an item the query names exactly (`Q21`, `q21`, `21`, `w-12`, `LAW-4`: a number or a handle, alone);
 * then one with each word at the start of a word of it (`w-1` starts `w-14`); then one with a word only inside;
 * and within each of these what is open before what is closed, then what is of the work or task in view, then the
 * kind (work, task, question, law, event, paper, file, thing to do). With nothing typed: the open works, tasks and questions.
 *
 * @param view - Where the owner is: an item of the work or task in view ranks before an equal one of another.
 */
export function rankItems(items: readonly PaletteItem[], query: string, view: PaletteView): PaletteItem[] {
  const words = queryWords(query)
  const inViewScore = (one: PaletteItem): number => {
    return Number(view.work !== '' && one.work === view.work)
  }
  const ranked = items.flatMap((one) => {
    const tier = tierOfItem(one, words)
    const isOffered = words.length > 0 || (one.isOpen && KINDS_OFFERED_WITH_NO_QUERY.has(one.kind))
    return tier === undefined || !isOffered ? [] : [{ one, tier }]
  })
  return ranked
    .sort((a, b) => {
      return (
        a.tier - b.tier ||
        Number(b.one.isOpen) - Number(a.one.isOpen) ||
        inViewScore(b.one) - inViewScore(a.one) ||
        KIND_ORDER[a.one.kind] - KIND_ORDER[b.one.kind]
      )
    })
    .map(({ one }) => {
      return one
    })
}

/**
 * A text in parts, those where a word stands marked, to be drawn as text (never as markup). A text whose small form
 * is not as long as it is (some letters change length) is not marked.
 */
export function markedParts(text: string, words: readonly string[]): MarkedPart[] {
  const small = text.toLowerCase()
  const marked = small.length === text.length ? new Array<boolean>(text.length).fill(false) : undefined
  if (!marked) {
    return [{ text, isMatch: false }]
  }
  for (const word of words) {
    for (let at = word ? small.indexOf(word) : -1; at !== -1; at = small.indexOf(word, at + word.length)) {
      marked.fill(true, at, at + word.length)
    }
  }
  const parts: { text: string; isMatch: boolean }[] = []
  for (let at = 0; at < text.length; at++) {
    const isMatch = marked[at] ?? false
    const last = parts.at(-1)
    if (last?.isMatch === isMatch) {
      last.text += text.charAt(at)
    } else {
      parts.push({ text: text.charAt(at), isMatch })
    }
  }
  return parts
}
