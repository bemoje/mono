export interface ConfigDataStrategy<T> {
  /** the data of the config, or of another file of the kind when `filepath` is given: nothing when there is none */
  load(filepath?: string): T | undefined
  save(content: T): void
}
