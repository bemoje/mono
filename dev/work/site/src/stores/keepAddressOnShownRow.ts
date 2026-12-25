/**
 * What every list of the site keeps true: the address and the pane name the row the list shows. A thing gone to by a
 * link, the palette or the address that the filter hides: the filter goes, so the list shows it. Any other row shown,
 * as the top one of a bare address, or the top one a filter or new data leaves: the address names it, or none when the
 * list shows none.
 */
import { computed } from 'vue'
import { filters } from './placeState'
import { place } from './placeState'
import { selectName } from './placeState'
import { watch } from 'vue'

type Named = { readonly name: string }

/**
 * The list: whether it is in view, the name the address holds, the rows the filter leaves, the row it selects, and
 * the name of the row the address name stands for when that is not the name itself (an event behind a line).
 */
type ShownRowList = {
  readonly isInView: () => boolean
  readonly addressName: () => string
  readonly shownRows: () => readonly Named[]
  readonly selectedRow: () => Named | undefined
  readonly namedRowName?: () => string
}

/** Keeps the address on the row the list shows, for as long as the list is in view. */
export function keepAddressOnShownRow(list: ShownRowList): void {
  const isAddressNameHidden = computed(() => {
    const name = list.namedRowName ? list.namedRowName() : list.addressName()
    return (
      Boolean(name) &&
      !list.shownRows().some((row) => {
        return row.name === name
      })
    )
  })
  watch(
    [
      place,
      list.addressName,
      isAddressNameHidden,
      () => {
        return list.selectedRow()?.name ?? ''
      },
    ],
    ([where, name, isHidden, shown], [placeBefore, nameBefore]) => {
      if (!list.isInView()) {
        return
      }
      const isGoneTo = where !== placeBefore || name !== nameBefore
      if (isHidden && isGoneTo) {
        delete filters[where]
      } else if (shown !== name) {
        selectName(shown)
      }
    },
    { flush: 'post' }
  )
}
