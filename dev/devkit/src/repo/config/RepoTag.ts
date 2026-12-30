import type { RepoProvidedTag } from './RepoProvidedTag'
import repo from '../../../../../repo.config.ts'

/** A tag of the repo config, or one that devkit provides. */
export type RepoTag = keyof typeof repo.tags | RepoProvidedTag
