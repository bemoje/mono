/**
 * A mistake in the content of a config, and its place. The command `config check` lists it, and it is in the error of
 * each command that it stops.
 */
export type ConfigMistake = {
  /** The keys that lead to the value, such as `['defaults', 'app search', 'ext']`. */
  place: readonly string[]
  /** What is wrong with the value, such as `'Expected array, got 5'`. */
  message: string
}
