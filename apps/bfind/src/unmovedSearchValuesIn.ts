import type { ConfigMistake } from '@bemoje/cli-config/ConfigMistake'

/** A value of a search of before that is not moved, and where it is in the config. */
export type UnmovedSearchValue = { place: string[]; value: string }

/** What is said of a value of a search of before that is not moved. */
export const NOT_MOVED = 'which cannot be moved so that it finds what it did. Write anew what it is to find.'

/** What is wrong with the values of a search of before that are not moved: each is named. */
export function unmovedSearchValuesIn({
  unmovedSearchValues = [],
}: {
  defaults?: unknown
  unmovedSearchValues?: readonly UnmovedSearchValue[]
}): ConfigMistake[] {
  return unmovedSearchValues.map(({ place, value }) => {
    return { place, problem: `It has ${value}, ${NOT_MOVED}` }
  })
}
