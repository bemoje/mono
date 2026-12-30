import type { ReportedTag } from './ReportedTag'

/** Every tag of the repo, and the placeholders of their globs. */
export interface ReportedTags {
  /** Those of the repo config first. */
  tags: ReportedTag[]
  /** Each placeholder with the directories it stands for. */
  placeholders: Readonly<Record<string, readonly string[]>>
}
