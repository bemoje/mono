import type repo from '../../../../../repo.config.ts'

/** A kind of workspace, by the directory it is in: a lib, an app or a dev workspace. */
export type WorkspaceKind = keyof typeof repo.kinds
