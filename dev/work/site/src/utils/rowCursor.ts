/** Moving the selection through the rows of a list, by one or by a group: of every list of the console. */
type NamedRow = { readonly name: string }

export type RowCursor = {
  /** The place of the selected row in the rows shown; -1 when none is. */
  readonly indexOfCurrent: () => number
  /** The next row, or the one before; the last and the first stay. */
  readonly moveBy: (step: 1 | -1) => boolean
  /** The first row of the next group, or of the one before. */
  readonly moveByGroup: (step: 1 | -1) => boolean
}

/** What a list gives: its rows shown, the group of a row (a group of the Inbox, a day), the selected row, and how the owner selects. */
export function rowCursor<Row extends NamedRow>(list: {
  readonly rows: () => readonly Row[]
  readonly groupOf: (row: Row) => string
  readonly current: () => Row | undefined
  readonly choose: (name: string) => void
}): RowCursor {
  function indexOfCurrent(): number {
    return list.rows().findIndex((row) => {
      return row.name === list.current()?.name
    })
  }

  function selectRowAt(index: number): boolean {
    const row = list.rows()[index]
    if (!row || row.name === list.current()?.name) {
      return false
    }
    list.choose(row.name)
    return true
  }

  function moveBy(step: 1 | -1): boolean {
    return selectRowAt(Math.min(Math.max(indexOfCurrent() + step, 0), list.rows().length - 1))
  }

  function moveByGroup(step: 1 | -1): boolean {
    const groups = [
      ...new Set(
        list.rows().map((row) => {
          return list.groupOf(row)
        })
      ),
    ]
    const at = list.current()
    const toGroup = groups[(at ? groups.indexOf(list.groupOf(at)) : -1) + step]
    return toGroup === undefined
      ? false
      : selectRowAt(
          list.rows().findIndex((row) => {
            return list.groupOf(row) === toGroup
          })
        )
  }

  return { indexOfCurrent, moveBy, moveByGroup }
}
