import type { ConfigProblem } from './ConfigProblem'
import type { Tags } from '@bemoje/tags/Tags'

/** The tags of a repo, ready to be asked (`getRepoTags`). */
export interface RepoTags<Name extends string = string> {
  /** The tags of repo.config.ts, with each placeholder made the folders it stands for, and those devkit provides. */
  tags: Tags<Name>
  /**
   * For each tag that devkit provides, the files it is read from, as globs from the root: a change in one of them
   * changes what the tag has (`.gitignore` for `ignored`), so it decides the result of a tool whose query reaches it.
   */
  readFrom: Readonly<Partial<Record<Name, readonly string[]>>>
  /** The placeholders of a glob, each with the folders it stands for, as paths from the root. */
  placeholders: Readonly<Record<string, readonly string[]>>
  /** What could not be taken: a placeholder that is not known, a pattern of .gitignore that cannot be said. */
  problems: ConfigProblem[]
}
