/**
 * Something in the definitions of tags that cannot be taken as it is: a definition of the wrong form, a name of a tag
 * that is not there, tags that are made of each other in a cycle, a tag that says nothing (`tagProblems`). The tag
 * goes on as well as it can: a name that is not there is a tag with no path, as is a tag in a cycle and one of the
 * wrong form. Nothing throws.
 */
export type TagProblem = {
  /** The tag whose definition has the problem. */
  readonly tag: string
  /** One line, which names the tag. */
  readonly message: string
}
