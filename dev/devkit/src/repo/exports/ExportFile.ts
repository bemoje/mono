/** A file of a lib that is one of its exports: a source file or a type file of it other than the index. */
export interface ExportFile {
  /** The name it is exported by: the name of the file. */
  name: string
  /** The file, a path from the repo root. */
  file: string
  /** A value, from the directory of the source, or a type, from the directory of types in it. */
  kind: 'value' | 'type'
}
