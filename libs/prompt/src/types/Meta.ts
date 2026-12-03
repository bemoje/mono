/**
 * Meta data that the suggest functions attach to a choice: its index, the words of its title, and its original title.
 */
export interface Meta {
  index: number
  words: string[]
  origTitle: string
}
