import type { FileFolder } from './liveValues'
/** What a row says as words, and what the search, the filter and the address make of the rows. */
import type { SiteLine } from '../../../src/page/statusPage'
import type { SiteRow } from '../../../src/page/statusPage'
import type { SiteValue } from '../../../src/page/statusPage'
import type { StatusColumn } from '../../../src/page/statusPage'
import type { StatusGroup } from '../../../src/page/statusPage'
import type { StatusTabSpec } from '../../../src/page/statusPage'
import { full } from './ages'

export type Show = 'open' | 'done' | 'all'

/** What of the view decides which rows are listed. */
export type Looking = {
  readonly q: string
  readonly show: Show
  readonly cats: readonly string[]
  readonly noise: boolean
  readonly unfold: Readonly<Record<string, boolean>>
}

/** Where in a row a search word stands, when its line does not show it. */
export type Hit = {
  readonly where: string
  readonly before: string
  readonly word: string
  readonly after: string
}

type Part = { readonly where: string; readonly text: string }
type Parts = { readonly parts: readonly Part[]; readonly lowered: string }

/** The timeline's group of what is hidden until asked for. */
const NOISE = 'noise'
const HIT_BEFORE = 50
const HIT_AFTER = 90
const HASH = /^#([a-z]+)(?:\/([^/]+))?(?:\/(.+))?$/

/** Text of server-made HTML (Markdown with raw HTML off): no tags, and the entities it writes. */
function strip(html: string): string {
  return html
    .replaceAll(/<[^>]*>/g, ' ')
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&quot;', '"')
    .replaceAll('&amp;', '&')
    .replaceAll(/\s+/g, ' ')
    .trim()
}

function plainOf(value: SiteValue): string {
  if ('text' in value) {
    return value.text
  }
  if ('dim' in value) {
    return value.dim
  }
  if ('html' in value) {
    return strip(value.html)
  }
  if ('time' in value) {
    return full(value.time)
  }
  if ('commit' in value) {
    return value.commit.slice(0, 8)
  }
  if ('file' in value) {
    return (value.label ? `${value.label} ` : '') + value.file
  }
  if ('folder' in value) {
    return value.folder
  }
  if ('ref' in value) {
    return value.label ?? value.ref
  }
  if ('code' in value) {
    return value.code
  }
  if ('state' in value) {
    return value.state
  }
  return 'dialog' in value ? value.label : ''
}

/** The words of some values, for the search and a row's label. */
export function plain(values: readonly SiteValue[] | undefined): string {
  return (values ?? []).map(plainOf).join(' ')
}

export function lineText(line: SiteLine): string {
  return `${plain(line.key)} ${plain(line.value)}`
}

function dialogParts(row: SiteRow): Part[] {
  return (row.dialogs ?? []).flatMap((dialog): Part[] => {
    if (dialog.kind === 'paper') {
      return [{ where: dialog.paper.name, text: `${dialog.paper.name} ${dialog.paper.path} ${dialog.paper.text}` }]
    }
    if (dialog.kind === 'files') {
      return dialog.committed.map((file) => {
        return { where: 'files changed', text: file }
      })
    }
    return dialog.groups.flatMap((group) => {
      return group.lines.map((line) => {
        return { where: dialog.title, text: lineText(line) }
      })
    })
  })
}

/** Everything a row says, in parts: what its line shows (no name) first, then what only opening it or a dialog shows, each under the name of where it is. */
function partsOf(row: SiteRow): Parts {
  const shown = [row.id, row.title, row.state?.word ?? '', ...Object.values(row.cells).map(plain)].join(' ')
  const parts: Part[] = [
    { where: '', text: shown },
    ...(row.full ? [{ where: '', text: strip(row.full.html) }] : []),
    ...(row.options ?? []).map((option) => {
      return { where: 'options', text: `${option.say ?? ''} ${option.means}` }
    }),
    ...row.blocks.flatMap((block) => {
      return block.flatMap((section) => {
        return section.lines.map((line) => {
          return { where: section.label ?? 'details', text: lineText(line) }
        })
      })
    }),
    ...row.record.map((line) => {
      return { where: 'record', text: lineText(line) }
    }),
    ...dialogParts(row),
  ]
  return {
    parts,
    lowered: parts
      .map((part) => {
        return part.text
      })
      .join('\n')
      .toLowerCase(),
  }
}

// Not on the row: rows come from the server as they are, and a new answer brings new rows with it
const cache = new WeakMap<SiteRow, Parts>()

function cachedPartsOf(row: SiteRow): Parts {
  let parts = cache.get(row)
  if (!parts) {
    parts = partsOf(row)
    cache.set(row, parts)
  }
  return parts
}

export function wordsOf(q: string): string[] {
  return q.toLowerCase().split(/\s+/).filter(Boolean)
}

/** Whether a row holds every word. */
export function matchesAll(row: SiteRow, words: readonly string[]): boolean {
  const { lowered } = cachedPartsOf(row)
  return words.every((word) => {
    return lowered.includes(word)
  })
}

/** Where the first word stands, when the row's line does not show it. */
export function hitOf(row: SiteRow, words: readonly string[]): Hit | undefined {
  const [word] = words
  const [shown, ...others] = cachedPartsOf(row).parts
  if (word === undefined || !shown || shown.text.toLowerCase().includes(word)) {
    return undefined
  }
  for (const part of others) {
    const at = part.text.toLowerCase().indexOf(word)
    if (at !== -1) {
      const end = at + word.length
      return {
        where: part.where || 'its text',
        before: (at > HIT_BEFORE ? '...' : '') + part.text.slice(Math.max(0, at - HIT_BEFORE), at),
        word: part.text.slice(at, end),
        after:
          part.text.slice(end, end + HIT_AFTER).replaceAll(/\s+/g, ' ') +
          (part.text.length > end + HIT_AFTER ? '...' : ''),
      }
    }
  }
  return undefined
}

/** The rows a tab shows: under its chosen categories (a tab with chips) or the Open / Done / All filter, and the search. A search looks past the timeline's hiding of noise. */
export function visibleRows(rows: readonly SiteRow[], spec: StatusTabSpec, looking: Looking): SiteRow[] {
  const words = wordsOf(looking.q)
  return rows.filter((row) => {
    if (row.tab !== spec.id) {
      return false
    }
    if (spec.chips) {
      if (!looking.cats.includes(row.group)) {
        return false
      }
    } else if (!spec.filterless) {
      if (looking.show === 'open' && row.filter !== 'open') {
        return false
      }
      if (looking.show === 'done' && row.filter === 'open') {
        return false
      }
    }
    if (spec.id === 'timeline' && row.group === NOISE && !looking.noise && words.length === 0) {
      return false
    }
    return matchesAll(row, words)
  })
}

/** The Open / Done / All filter that shows a row jumped to: the one chosen when it shows the row, else All. */
export function showFor(row: SiteRow, spec: StatusTabSpec, show: Show): Show {
  if (spec.chips || spec.filterless || show === 'all') {
    return show
  }
  return (row.filter === 'open') === (show === 'open') ? show : 'all'
}

/** A tab's number: what is open there, as its rows count themselves; while a search is on, how many of its rows match. None for a tab that counts none. */
export function tabCount(rows: readonly SiteRow[], spec: StatusTabSpec, looking: Looking): number | undefined {
  if (wordsOf(looking.q).length > 0) {
    return visibleRows(rows, spec, looking).length
  }
  const counted = rows.filter((row) => {
    return row.tab === spec.id && row.count
  })
  if (counted.length === 0) {
    return undefined
  }
  return counted.reduce((sum, row) => {
    return sum + (row.filter === 'open' ? (row.count ?? 0) : 0)
  }, 0)
}

/** Whether a group's rows are hidden: a folded group, not asked to show them, while no search is on (a search shows what matches). */
export function isFolded(group: StatusGroup, tabId: string, looking: Looking): boolean {
  if (!group.folded || wordsOf(looking.q).length > 0) {
    return false
  }
  return !looking.unfold[`${tabId}/${group.id}`]
}

/** What the address after # says: a tab, perhaps a row of it by its name or one it had, perhaps a dialog of the row. */
export function parseHash(
  hash: string,
  tabIds: readonly string[],
  rows: readonly SiteRow[]
): { tab: string; sel: string; dialog: string } | undefined {
  const match = HASH.exec(hash)
  const [, tab, rowPart, dialogPart] = match ?? []
  if (!tab || !tabIds.includes(tab)) {
    return undefined
  }
  let id = ''
  let dialog = ''
  try {
    id = rowPart ? decodeURIComponent(rowPart) : ''
    dialog = dialogPart ? decodeURIComponent(dialogPart) : ''
  } catch {
    id = ''
  }
  const found = rows.find((row) => {
    return row.tab === tab && (row.id === id || row.was?.includes(id))
  })
  return { tab, sel: found?.id ?? '', dialog: found ? dialog : '' }
}

/** A tab by its name. */
export function specOf(tabs: readonly StatusTabSpec[], id: string): StatusTabSpec | undefined {
  return tabs.find((tab) => {
    return tab.id === id
  })
}

/** What a screen reader says of a row's line: its cells, each under its column's name. */
export function labelOf(
  row: SiteRow,
  columns: readonly StatusColumn[],
  state: { readonly word: string } | undefined,
  news: string
): string {
  return columns
    .map((column) => {
      if (column.id === 'state') {
        return state?.word ?? ''
      }
      if (column.id === 'title') {
        return row.title
      }
      if (column.id === 'news') {
        return news
      }
      const said = plain(row.cells[column.id])
      return said && column.label ? `${column.label} ${said}` : said
    })
    .filter(Boolean)
    .join(', ')
}

/** The lines of a dialog that hold every word of its filter. */
export function filterLines(lines: readonly SiteLine[], words: readonly string[]): SiteLine[] {
  return lines.filter((line) => {
    const text = lineText(line).toLowerCase()
    return words.every((word) => {
      return text.includes(word)
    })
  })
}

/** The files of a Files dialog that hold every word of its filter, in the folders that still hold one. */
export function filterFiles(folders: readonly FileFolder[], words: readonly string[]): FileFolder[] {
  return folders
    .map((folder) => {
      return {
        folder: folder.folder,
        files: folder.files.filter((file) => {
          const text = `${file.path} ${file.state} ${file.committed ? 'committed' : 'not committed'}`.toLowerCase()
          return words.every((word) => {
            return text.includes(word)
          })
        }),
      }
    })
    .filter((folder) => {
      return folder.files.length > 0
    })
}
