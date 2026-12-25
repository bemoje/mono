/** A peer dependency that an installed package declares, as the lock file records it. */
export type LockedPeer = {
  /** The installed package that declares it. */
  readonly package: string
  /** The package it asks for. */
  readonly peer: string
  readonly range: string
}
