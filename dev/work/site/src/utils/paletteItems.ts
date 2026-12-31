import type { SiteFound } from '../../../src/server/siteTypes'
import type { SiteHit } from '../../../src/server/siteTypes'
import type { SiteThings } from '../../../src/server/siteTypes'
import { shortWorkOrTaskName } from './workNames'

export type PaletteKind = 'work' | 'task' | 'question' | 'law' | 'event' | 'paper' | 'file' | 'do'

/** What Enter does: go to an address of the site, copy a path, or do one of the two things. */
export type PaletteAction =
  { readonly address: string } | { readonly copy: string } | { readonly does: 'record' | 'law' }

export type PaletteItem = {
  /** Unique among the items shown, and what the element's id is made of. */
  readonly id: string
  readonly kind: PaletteKind
  /** The first column: `w-14`, `t-3`, Q20, `LAW-4`, `'paper'`, `'file'`, the key of a thing to do. */
  readonly label: string
  /** Before the text, not matched: where a paper's line is. */
  readonly lead: string
  readonly text: string
  /** After the text, quieter, matched but not marked. */
  readonly note: string
  /** What waits or works: it ranks before what is closed. */
  readonly isOpen: boolean
  /** The short name of its work or task, `w-14`, `t-3`, or none. */
  readonly work: string
  /** What a query may name it by exactly, small: `w-14`, `14`. */
  readonly names: readonly string[]
  readonly go: PaletteAction
}

// Of these the number alone names them too: a bare number names a work
const KINDS_NAMED_BY_NUMBER: ReadonlySet<PaletteKind> = new Set(['work', 'question', 'law'])

type Thing = SiteThings['things'][number]

/** The works, tasks, questions, laws and what was said or left open, as the server gives them to rank. */
export function thingItems(things: SiteThings): PaletteItem[] {
  return things.things.map((thing, index) => {
    const { kind, name, text, note, isOpen, address } = thing
    return paletteItem({
      id: `${kind}:${name}:${index}`,
      kind,
      label: name,
      text,
      note,
      isOpen,
      work: thing.work ?? '',
      names: namesOf(thing),
      go: { address },
    })
  })
}

function paletteItem(
  made: Partial<PaletteItem> & Pick<PaletteItem, 'id' | 'kind' | 'label' | 'text' | 'go'>
): PaletteItem {
  return { lead: '', note: '', isOpen: false, work: '', names: [], ...made }
}

function namesOf({ kind, name }: Thing): string[] {
  if (kind === 'event') {
    return []
  }
  const small = name.toLowerCase()
  const number = /\d+$/.exec(small)?.[0]
  return number && KINDS_NAMED_BY_NUMBER.has(kind) ? [small, number] : [small]
}

/**
 * What the server found, in its order: a line of a paper opens the paper on its work's page, a path goes to the work
 * or task that changed it, or, when none did, is copied.
 */
export function serverHitItems(found: SiteFound): PaletteItem[] {
  return found.hits.flatMap((hit): PaletteItem[] => {
    const work = shortWorkOrTaskName(hit.work ?? hit.task)
    if (hit.line) {
      return work ? [paperLineItem({ path: hit.path, line: hit.line }, work)] : []
    }
    return [
      paletteItem({
        id: `file:${work}:${hit.path}`,
        kind: 'file',
        label: 'file',
        text: hit.path,
        note: work ? `changed in ${work}` : 'of no work: Enter copies the path',
        work,
        go: work ? { address: work } : { copy: hit.path },
      }),
    ]
  })
}

// A line of a paper the server found the words in.
type PaperLine = { readonly path: string; readonly line: NonNullable<SiteHit['line']> }

function paperLineItem(hit: PaperLine, work: string): PaletteItem {
  return paletteItem({
    id: `paper:${hit.path}:${hit.line.n}`,
    kind: 'paper',
    label: 'paper',
    lead: `${work} / ${fileNameOf(hit.path)}: `,
    text: `"${hit.line.text.trim()}"`,
    note: `line ${hit.line.n}`,
    work,
    go: { address: `${work}/${encodeURIComponent(hit.path)}` },
  })
}

function fileNameOf(path: string): string {
  return path.slice(path.lastIndexOf('/') + 1)
}

/**
 * The two things to do, whatever the query is: record on the work or task in view (or on none, elsewhere), make a
 * law. A page that is not live says so on each.
 */
export function doItems(how: {
  /** What the record form says it is on: `w-14`, `t-3`, `'none'`, or nothing for a closed or missing one. */
  readonly recordLabel: string | undefined
  readonly isConnectionLost: boolean
}): PaletteItem[] {
  const kinds = 'a decision, a note, put off, blocked, found'
  const note = how.isConnectionLost ? 'not live: it cannot be sent now' : ''
  const things: PaletteItem[] = [
    ...(how.recordLabel
      ? [
          paletteItem({
            id: 'do:record',
            kind: 'do',
            label: 'r',
            text:
              how.recordLabel === 'none'
                ? `Record an event, on no work or task: ${kinds}`
                : `Record on ${how.recordLabel}: ${kinds}`,
            go: { does: 'record' },
          }),
        ]
      : []),
    paletteItem({ id: 'do:law', kind: 'do', label: 'm', text: 'Make a law', go: { does: 'law' } }),
  ]
  return things.map((one) => {
    return { ...one, note }
  })
}
