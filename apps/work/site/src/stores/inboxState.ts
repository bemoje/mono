/**
 * The Inbox as the owner sees it: its rows, narrowed by a chip and the words after `/`, the one selected (the top
 * row while none is), and what became of the selected thing when it went away. The data comes from `workData`, the
 * selection lives in the address (`placeState`).
 */
import type { InboxGroup } from '../utils/inboxRows'
import type { InboxRow } from '../utils/inboxRows'
import { clock } from '../utils/ages'
import { computed } from 'vue'
import { filters } from './placeState'
import { goneWords } from '../utils/inboxRows'
import { markLooked } from './lookedState'
import { now } from './workData'
import { place } from './placeState'
import { ref } from 'vue'
import { rowsOf } from '../utils/inboxRows'
import { select } from './placeState'
import { selected } from './placeState'
import { site } from './workData'
import { useCopy } from '../composables/useCopy'
import { watch } from 'vue'

/** Which groups a chip shows: none of them narrows nothing. */
export type InboxChip = '' | 'needs' | 'work' | 'pieces'

export const CHIPS: readonly { readonly id: InboxChip; readonly label: string }[] = [
  { id: '', label: 'Everything' },
  { id: 'needs', label: 'Needs you' },
  { id: 'work', label: 'At work' },
  { id: 'pieces', label: 'Pieces' },
]

/** A thing that left the list while it was selected, and what became of it. */
type Gone = { readonly words: string; readonly name: string }

/** The row that takes the place of a thing that went: the next one that is still there, else the one before. */
function neighbourOf(name: string, before: readonly InboxRow[], after: readonly InboxRow[]): InboxRow | undefined {
  const at = before.findIndex((row) => {
    return row.name === name
  })
  const names = new Set(
    after.map((row) => {
      return row.name
    })
  )
  const later = before.slice(at + 1).find((row) => {
    return names.has(row.name)
  })
  const earlier = before.slice(0, at).findLast((row) => {
    return names.has(row.name)
  })
  return after.find((row) => {
    return row.name === (later ?? earlier)?.name
  })
}

const { copied, copy } = useCopy()

/** What `y` copied, for a moment. */
export { copied }

/** Every row of the Inbox: the groups in order. */
const allRows = computed(() => {
  return site.value ? rowsOf(site.value, now.value) : []
})

export const chip = computed(() => {
  return (filters.inbox?.chip ?? '') as InboxChip
})

export const words = computed(() => {
  return filters.inbox?.words ?? ''
})

function isShown(row: InboxRow): boolean {
  const needle = words.value.trim().toLowerCase()
  const text = `${row.label} ${row.pill} ${row.title} ${row.piece}`.toLowerCase()
  return (!chip.value || row.group === chip.value) && text.includes(needle)
}

/** The rows the chip and the words leave. */
export const shown = computed(() => {
  return allRows.value.filter(isShown)
})

/** How many of everything there are: of the whole, never of what is shown. A thing put off counts as none. */
export const counts = computed(() => {
  const counted = allRows.value.filter((row) => {
    return row.group !== 'needs' || row.needsYou
  })
  const inGroup = (group: InboxGroup): number => {
    return counted.filter((row) => {
      return row.group === group
    }).length
  }
  return { all: counted.length, needs: inGroup('needs'), work: inGroup('work'), pieces: inGroup('pieces') }
})

/** The selected row; the top one while the address names none the list shows. */
export const current = computed(() => {
  return (
    shown.value.find((row) => {
      return row.name === selected.value
    }) ?? shown.value[0]
  )
})

/** Set when the selected thing went away; kept until the owner moves. */
export const gone = ref<Gone>()

/** Selects a row, as the owner's own move. */
export function choose(name: string): void {
  gone.value = undefined
  select(name)
}

function chooseAt(index: number): boolean {
  const row = shown.value[index]
  if (!row || row.name === current.value?.name) {
    return false
  }
  choose(row.name)
  return true
}

function indexOfCurrent(): number {
  return shown.value.findIndex((row) => {
    return row.name === current.value?.name
  })
}

/** The next row, or the one before; the last and the first stay. */
export function moveBy(step: 1 | -1): boolean {
  return chooseAt(Math.min(Math.max(indexOfCurrent() + step, 0), shown.value.length - 1))
}

/** The first row of the next group, or of the one before. */
export function moveByGroup(step: 1 | -1): boolean {
  const groups = [
    ...new Set(
      shown.value.map((row) => {
        return row.group
      })
    ),
  ]
  const toGroup = groups[groups.indexOf(current.value?.group ?? 'needs') + step]
  return toGroup === undefined
    ? false
    : chooseAt(
        shown.value.findIndex((row) => {
          return row.group === toGroup
        })
      )
}

/** The next row that waits on the owner, after the selected one and round to the top. */
export function moveToNeed(): boolean {
  const rows = shown.value
  const from = indexOfCurrent()
  const next = [...rows.slice(from + 1), ...rows.slice(0, from)].find((row) => {
    return row.needsYou
  })
  if (next) {
    choose(next.name)
  }
  return Boolean(next)
}

/** Narrows the list to the groups of a chip. */
export function setChip(id: InboxChip): void {
  const filter = (filters.inbox ??= {})
  filter.chip = id
}

/** The chip after this one, round to the first. */
export function nextChip(): void {
  const at = CHIPS.findIndex((each) => {
    return each.id === chip.value
  })
  setChip(CHIPS[(at + 1) % CHIPS.length]?.id ?? '')
}

/** Narrows the list to the rows with these words. */
export function setWords(typed: string): void {
  const filter = (filters.inbox ??= {})
  filter.words = typed
}

/** Copies the selected row's name: `Q21`, `LAW-5`, `w-12`. */
export function copyName(): boolean {
  const row = current.value
  if (row) {
    void copy(row.label)
  }
  return Boolean(row)
}

let lastName = ''

watch(selected, (name) => {
  if (name) {
    lastName = name
  }
})

/**
 * The list never jumps: the selection is a thing, not an index. When the selected thing leaves the data (answered
 * elsewhere, an agent reported), the selection goes to its neighbour and `gone` says what became of it.
 */
watch(allRows, (rows, before) => {
  const was = before.find((row) => {
    return row.name === lastName
  })
  const isGone =
    was &&
    place.value === 'inbox' &&
    !rows.some((row) => {
      return row.name === was.name
    })
  if (!was || !isGone || !site.value) {
    return
  }
  gone.value = { words: goneWords(was, site.value, clock), name: was.name }
  const next = neighbourOf(was.name, before.filter(isShown), shown.value)
  if (next) {
    select(next.name)
  }
})

/** A piece's summary, shown, is looked at: the top bar then leaves its news out until something new comes in. */
watch([current, site], () => {
  if (place.value === 'inbox' && current.value?.thing.kind === 'piece') {
    markLooked(current.value.thing.piece.handle)
  }
})
