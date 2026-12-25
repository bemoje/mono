import type repo from '../../../../../repo.config.ts'

/** A kind of workspace that devkit builds and publishes: a lib or an app, by the folder it is in (`kinds`). */
export type WorkspaceKind = keyof typeof repo.kinds
