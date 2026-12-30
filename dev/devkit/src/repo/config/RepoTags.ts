import type { ConfigProblem } from './ConfigProblem'
import type { Tags } from '@bemoje/tags/Tags'

/** The tags of a repo, ready to be asked. */
export interface RepoTags<Name extends string = string> {
  /** The tags of the repo config, with each placeholder made the directories it stands for, and those devkit provides. */
  tags: Tags<Name>
  /** The placeholders of a glob, each with the directories it stands for, as paths from the root. */
  placeholders: Readonly<Record<string, readonly string[]>>
  /** What could not be taken: a placeholder that is not known, a pattern of .gitignore that cannot be said. */
  problems: ConfigProblem[]
}
