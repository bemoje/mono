/**
 * The functions that color each kind of text in a table formatted by TableFormatter.
 */
export interface FormatTableColors {
  separator: (s: string) => string
  columnHeader: (s: string) => string
  rowHeader: (s: string) => string
  string: (s: string) => string
  positiveNumber: (s: string) => string
  negativeNumber: (s: string) => string
  booleanTrue: (s: string) => string
  booleanFalse: (s: string) => string
}
