/** A workspace whose source a bundle may hold. */
export interface BundledWorkspace {
  /** Its directory, absolute. */
  dirpath: string
  /** Its package name, where others import it by that. */
  name?: string
}
