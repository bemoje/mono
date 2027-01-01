/** Something wrong in the content of a config, and where it is. */
export type ConfigMistake = {
  /** the keys that lead to it, as `['defaults', 'app search', 'dirs']` */
  place: readonly string[]
  problem: string
}
