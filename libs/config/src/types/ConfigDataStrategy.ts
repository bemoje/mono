/** Where a config is kept: how its content is loaded and saved. */
export interface ConfigDataStrategy<T> {
  /** the content of the config as it was last loaded or saved, when the strategy keeps it: for a copy of it */
  readonly text?: string
  /** the data of the config, or of another file of the kind when `filepath` is given: nothing when there is none */
  load(filepath?: string): T | undefined
  save(content: T): void
}
