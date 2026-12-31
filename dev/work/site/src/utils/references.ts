// A question, a law, a work or a task, and a question of a work or a task
const REFERENCE = /^(Q\d+|LAW-\d+|[wt]-\d+(\/Q\d+)?)$/

/**
 * Whether a name is one a link of a text may hold. The server makes the links with a pattern of its own, which the
 * site cannot import.
 */
export function isReference(name: string): boolean {
  return REFERENCE.test(name)
}

/** The address a name of a text's link goes to; none for what is no name. */
export function addressOfReference(name: string): string | undefined {
  if (!isReference(name)) {
    return undefined
  }
  return name.startsWith('LAW-') ? `laws/${name}` : name
}
