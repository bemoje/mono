import type { TagProblem } from './types/TagProblem'
import type { Tags } from './types/Tags'
import { compileTags } from './internal/compileTags'

/**
 * What is wrong with the definitions of a set of tags, each one line that names the tag (`TagProblem`): a definition
 * of the wrong form or with a key a tag does not have, a name in `any`, `all` or `not` that is no tag, tags that are
 * made of each other in a cycle, a tag that says nothing. Each such tag goes on with no path, or without what is wrong.
 * Empty when nothing is.
 */
export function tagProblems(tags: Tags<string>): TagProblem[] {
  return compileTags(tags).problems
}
