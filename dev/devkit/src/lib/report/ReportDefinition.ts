/** A report that the site of the work app shows. */
export type ReportDefinition = {
  readonly name: string
  readonly title: string
  /** Stored: made by itself. Slow: stored, made only when asked for. Asked: made with its input, and not stored. */
  readonly kind: 'stored' | 'slow' | 'asked'
  /** Every column of its rows, in order. The site shows the name as the heading. */
  readonly columns: readonly string[]
  /** The columns whose numbers are fractions of one, shown as percentages. */
  readonly percents?: readonly string[]
  /** What makes it stale besides the tree. */
  readonly staleWith?: readonly ('commit' | 'ignored')[]
  /** Of an asked report: what the reader gives. */
  readonly input?: 'query' | 'file'
}
