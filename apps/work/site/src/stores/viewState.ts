import type { Show } from '../utils/rowSearch'
/**
 * What the owner looks at: the tab, the search, the filter, what is open and where he is. It is kept in
 * `sessionStorage`, so a reload finds the page as it was, and in the address (`#tab/row/dialog`), so a link to a row
 * or a dialog works.
 */
import type { SiteData } from '../../../src/server/siteData'
import type { SiteRow } from '../../../src/page/statusPage'
import { data } from './siteState'
import { matchesAll } from '../utils/rowSearch'
import { nextTick } from 'vue'
import { parseHash } from '../utils/rowSearch'
import { reactive } from 'vue'
import { showFor } from '../utils/rowSearch'
import { watch } from 'vue'
import { wordsOf } from '../utils/rowSearch'

export type View = {
  tab: string
  q: string
  show: Show
  /** The groups of the tab with chips that are shown. */
  cats: string[]
  /** The timeline shows what is noise. */
  noise: boolean
  /** By `tab/row`: opened (true) or closed (false) by the owner. A row he never touched is not here. */
  open: Record<string, boolean>
  /** By `tab/row/section`: opened or closed by the owner. */
  secs: Record<string, boolean>
  /** By `tab/group`: a folded group he asked to see. */
  unfold: Record<string, boolean>
  /** The row he looked at last, by its name. */
  sel: string
  /** The dialog of that row that is open. */
  dialog: string
  /** The filter of the dialog. */
  df: string
  /** The row that is marked for a moment after a jump to it. */
  flash: string
  scroll: number
}

const STORE = 'work-status-page'
const FLASH_MS = 700
const SCROLL_DELAY_MS = 150
const MOST_OPEN_BY_SEARCH = 5

export const view = reactive<View>({
  tab: '',
  q: '',
  show: 'open',
  cats: [],
  noise: false,
  open: {},
  secs: {},
  unfold: {},
  sel: '',
  dialog: '',
  df: '',
  flash: '',
  scroll: 0,
})

const rowKey = (row: SiteRow): string => {
  return `${row.tab}/${row.id}`
}

/** What a former visit kept, as far as it still fits what a view holds. */
function savedView(): Record<string, unknown> {
  try {
    const saved: unknown = JSON.parse(sessionStorage.getItem(STORE) ?? 'null')
    return typeof saved === 'object' && saved !== null ? (saved as Record<string, unknown>) : {}
  } catch {
    return {}
  }
}

function restoreSaved(): void {
  const target = view as Record<string, unknown>
  for (const [key, value] of Object.entries(savedView())) {
    const own = target[key]
    if (
      key !== 'flash' &&
      value !== null &&
      typeof value === typeof own &&
      Array.isArray(value) === Array.isArray(own)
    ) {
      target[key] = value
    }
  }
}

/** Lets go of what is kept of rows that are no more, so it does not grow for ever; a dialog of a row that is gone closes. */
function forgetGone(rows: readonly SiteRow[]): void {
  const known = new Set(rows.map(rowKey))
  for (const key of Object.keys(view.open)) {
    if (!known.has(key)) {
      delete view.open[key]
    }
  }
  for (const key of Object.keys(view.secs)) {
    if (!known.has(key.slice(0, key.lastIndexOf('/')))) {
      delete view.secs[key]
    }
  }
  if (view.dialog && !known.has(`${view.tab}/${view.sel}`)) {
    view.dialog = ''
  }
}

function applyAddress(site: SiteData): void {
  const named = parseHash(
    location.hash,
    site.tabs.map((tab) => {
      return tab.id
    }),
    site.rows
  )
  if (!named) {
    return
  }
  view.tab = named.tab
  if (named.sel) {
    view.sel = named.sel
    view.open[`${named.tab}/${named.sel}`] = true
    view.dialog = named.dialog
    // A row named by the address, in a folded group: its group opens
    const row = site.rows.find((one) => {
      return one.tab === named.tab && one.id === named.sel
    })
    if (row) {
      view.unfold[`${row.tab}/${row.group}`] = true
    }
  }
}

function addressOf(): string {
  const row = view.sel ? `/${encodeURIComponent(view.sel)}` : ''
  const dialog = view.sel && view.dialog ? `/${encodeURIComponent(view.dialog)}` : ''
  return `#${view.tab}${row}${dialog}`
}

function keep(): void {
  try {
    sessionStorage.setItem(STORE, JSON.stringify({ ...view, flash: '' }))
    history.replaceState(null, '', addressOf())
  } catch {
    // No storage or no history: the page still works
  }
}

/** The view as it was kept, then as the address says, for the first rows that came. */
function restoreView(site: SiteData): void {
  restoreSaved()
  applyAddress(site)
  view.tab = site.tabs.some((tab) => {
    return tab.id === view.tab
  })
    ? view.tab
    : (site.tabs[0]?.id ?? '')
  if (view.cats.length === 0) {
    view.cats = (
      site.tabs.find((tab) => {
        return tab.chips
      })?.groups ?? []
    ).map((group) => {
      return group.id
    })
  }
  forgetGone(site.rows)
}

/** Starts the view with the first rows that came: restores it, then keeps it and follows the address, until the returned function is called. */
export function startView(site: SiteData): () => void {
  restoreView(site)
  keep()
  void nextTick(() => {
    window.scrollTo(0, view.scroll)
  })
  let scrollTimer: ReturnType<typeof setTimeout> | undefined
  const onScroll = (): void => {
    clearTimeout(scrollTimer)
    scrollTimer = setTimeout(() => {
      view.scroll = window.scrollY
    }, SCROLL_DELAY_MS)
  }
  const onHashChange = (): void => {
    if (data.value) {
      applyAddress(data.value)
    }
  }
  const stopKeeping = watch(view, keep, { deep: true })
  const stopForgetting = watch(data, (site) => {
    if (site) {
      forgetGone(site.rows)
    }
  })
  window.addEventListener('scroll', onScroll)
  window.addEventListener('hashchange', onHashChange)
  return () => {
    stopKeeping()
    stopForgetting()
    window.removeEventListener('scroll', onScroll)
    window.removeEventListener('hashchange', onHashChange)
    clearTimeout(scrollTimer)
  }
}

/** Shows another tab. */
export function goTo(tab: string): void {
  view.tab = tab
  view.sel = ''
  view.dialog = ''
}

/** Whether a row is open: when the owner opened it; one he never touched is open while a search finds five rows or fewer. One he closed stays closed. */
export function isOpen(row: SiteRow, listed: number): boolean {
  return view.open[rowKey(row)] ?? (wordsOf(view.q).length > 0 && listed <= MOST_OPEN_BY_SEARCH)
}

export function setOpen(row: SiteRow, open: boolean): void {
  view.open[rowKey(row)] = open
  view.sel = open ? row.id : ''
}

/** The rows a search may have opened: those it finds that the owner never opened or closed. */
function rowsOpenBySearch(): SiteRow[] {
  const words = wordsOf(view.q)
  return words.length === 0
    ? []
    : (data.value?.rows ?? []).filter((row) => {
        return view.open[rowKey(row)] === undefined && matchesAll(row, words)
      })
}

/** Whether a row may be open on any tab. */
export function hasOpenRows(): boolean {
  return Object.values(view.open).some(Boolean) || rowsOpenBySearch().length > 0
}

/** Closes every open row, on every tab; its sections stay as he left them for when it opens again. */
export function closeAllRows(): void {
  for (const row of rowsOpenBySearch()) {
    view.open[rowKey(row)] = false
  }
  for (const [key, open] of Object.entries(view.open)) {
    if (open) {
      view.open[key] = false
    }
  }
  view.sel = ''
  view.dialog = ''
}

/** Opens one of a row's dialogs. */
export function openDialog(row: SiteRow, id: string): void {
  view.tab = row.tab
  view.sel = row.id
  view.dialog = id
  view.df = ''
}

/** Shows the row that a name stands for, opened, and marks it for a moment: its tab, its group and the filter are made to show it. */
export function jumpTo(ref: string): void {
  const site = data.value
  const row =
    site?.rows.find((one) => {
      return one.id === ref
    }) ??
    site?.rows.find((one) => {
      return one.was?.includes(ref)
    })
  const spec = site?.tabs.find((tab) => {
    return tab.id === row?.tab
  })
  if (!row || !spec) {
    return
  }
  view.tab = row.tab
  view.dialog = ''
  if (spec.chips && !view.cats.includes(row.group)) {
    view.cats.push(row.group)
  }
  view.show = showFor(row, spec, view.show)
  if (row.group === 'noise') {
    view.noise = true
  }
  // A row in a folded group is shown: its group opens
  if (
    spec.groups.some((group) => {
      return group.id === row.group && group.folded
    })
  ) {
    view.unfold[`${row.tab}/${row.group}`] = true
  }
  if (!matchesAll(row, wordsOf(view.q))) {
    view.q = ''
  }
  view.open[rowKey(row)] = true
  view.sel = row.id
  view.flash = row.id
  void nextTick(() => {
    const line = document.querySelector(`[data-row="${CSS.escape(row.id)}"]`)
    line?.scrollIntoView({ block: 'center' })
    line?.querySelector<HTMLElement>('[data-line]')?.focus({ preventScroll: true })
    setTimeout(() => {
      view.flash = ''
    }, FLASH_MS)
  })
}

/** Whether a section of an opened row is open: as the owner left it, else as the section starts. */
export function isSectionOpen(key: string, section: { readonly closed?: true }): boolean {
  return view.secs[key] ?? !section.closed
}

export function flipSection(key: string, section: { readonly closed?: true }): void {
  view.secs[key] = !isSectionOpen(key, section)
}
