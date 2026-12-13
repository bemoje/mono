/** The chips a list is narrowed by: each with what it narrows to, and its words. */
export type ListChip<Id extends string> = { readonly id: Id; readonly label: string }

/** The chip after the one on, round to the first. */
export function nextChipId<Id extends string>(chips: readonly ListChip<Id>[], current: Id): Id | undefined {
  const at = chips.findIndex((chip) => {
    return chip.id === current
  })
  return chips[(at + 1) % chips.length]?.id
}
