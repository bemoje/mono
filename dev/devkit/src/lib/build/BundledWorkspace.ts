/** A workspace whose source a bundle may hold. */
export interface BundledWorkspace {
  /** Its folder, absolute. */
  dirpath: string
  /** Its package name, where others import it by that. */
  name?: string
}
