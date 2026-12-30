import type { Options } from 'csv-parser'

/**
 * The options of csv-parser, without the raw one: with it, the headers of the file give an empty object for every
 * row.
 */
export type CsvFileOptions = Omit<Options, 'raw'> & {
  // not only left out: an object that is not a literal could still bring it
  readonly raw?: never
}
