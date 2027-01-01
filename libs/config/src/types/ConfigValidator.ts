/** How a config is checked, and filled in with its defaults. */
export interface ConfigValidator<T> {
  /**
   * Throws for content that is not valid with its defaults filled in. `undefined`, when there is no content, gives
   * the defaults. It may change the content it is handed.
   */
  applyDefaults(content: unknown): T
}
