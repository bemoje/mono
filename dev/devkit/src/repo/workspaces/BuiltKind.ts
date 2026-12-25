import type { WorkspaceKind } from './WorkspaceKind'

/** A kind of workspace that devkit builds and publishes: a dev workspace runs from its source. */
export type BuiltKind = Exclude<WorkspaceKind, 'dev'>
