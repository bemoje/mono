/** Where a config is kept, and how its text is read. */
export interface ConfigStore<T> {
  /** the text as it is kept, unread: nothing when there is none */
  read(): string | undefined
  /** what the text says. Throws for text that cannot be read */
  parse(text: string): unknown
  /** keeps the content, and returns the text kept */
  write(content: T): string
}
