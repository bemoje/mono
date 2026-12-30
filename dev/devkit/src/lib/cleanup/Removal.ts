/** A file or directory that was to be removed, and why it was not, when it was not. */
export type Removal = { readonly path: string; readonly error?: string }
