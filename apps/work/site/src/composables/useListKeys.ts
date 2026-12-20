/** The keys every list of the console shares, and its selected row kept in view. */
import type { KeyHandlers } from './useKeys'
import { useKeys } from './useKeys'
import { useScrollToRow } from './useScrollToRow'

/** What a list moves and copies by, and the name of its selected row. */
type ListMoves = {
  readonly moveBy: (step: 1 | -1) => boolean
  readonly moveByGroup: (step: 1 | -1) => boolean
  readonly copyName: () => boolean
  readonly selectedRowName: () => string | undefined
}

/** The keys of the scope `list`: the next and previous row and group, copy, and the list's own `extra`; while `isOn` holds. */
export function useListKeys(
  list: ListMoves,
  extra: KeyHandlers<'list'> = {},
  isOn: () => boolean = () => {
    return true
  }
): void {
  useKeys(
    'list',
    {
      next: () => {
        return list.moveBy(1)
      },
      previous: () => {
        return list.moveBy(-1)
      },
      nextGroup: () => {
        return list.moveByGroup(1)
      },
      previousGroup: () => {
        return list.moveByGroup(-1)
      },
      copy: list.copyName,
      ...extra,
    },
    isOn
  )
  useScrollToRow(list.selectedRowName)
}
