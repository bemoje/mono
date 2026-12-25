/** A file of a lib that is one of its exports: a file of its src/ or src/types/ other than the index. */
export interface ExportFile {
  /** The name it is exported by: the name of the file. */
  name: string
  /** The file, a path from the repo root. */
  file: string
  /** A value, in src/, or a type, in src/types/. */
  kind: 'value' | 'type'
}
