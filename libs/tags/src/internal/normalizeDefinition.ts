/** A definition of a tag in one form, whatever form it was written in. */
export type NormalizedDefinition = {
  files: string[]
  any: string[]
  all: string[]
  not: string[]
  what?: string
  /** It says none of files, any, all and not: it has no path. */
  isEmpty: boolean
}

const KEYS = ['files', 'any', 'all', 'not', 'what']

/**
 * A definition of a tag (`TagDefinition`) in one form, and what is wrong with it, each a text that follows the name of
 * the tag. What is of the wrong form is left out.
 */
export default function normalizeDefinition(value: unknown): {
  definition: NormalizedDefinition
  problems: string[]
} {
  const problems: string[] = []
  const isStrings = (at: unknown): at is string[] => {
    return (
      Array.isArray(at) &&
      at.every((one) => {
        return typeof one === 'string'
      })
    )
  }
  const listOf = (at: unknown, key: string, what: string): string[] => {
    const list = typeof at === 'string' && key === 'files' ? [at] : (at ?? [])
    if (isStrings(list)) {
      return list
    }
    problems.push(`${key} has to be ${what}, and is left out.`)
    return []
  }
  const isObject = !!value && typeof value === 'object' && !Array.isArray(value)
  const object = (isObject ? value : { files: value }) as Record<string, unknown>
  for (const key of Object.keys(object).filter((key) => {
    return !KEYS.includes(key)
  })) {
    problems.push(`${key} is no key of a tag, and is left out. A tag has ${KEYS.join(', ')}.`)
  }
  if (object.what !== undefined && typeof object.what !== 'string') {
    problems.push('what has to be a string, and is left out.')
  }
  const names = 'a list of names of tags'
  const definition: NormalizedDefinition = {
    files: listOf(object.files, 'files', 'a glob or a list of globs'),
    any: listOf(object.any, 'any', names),
    all: listOf(object.all, 'all', names),
    not: listOf(object.not, 'not', names),
    ...(typeof object.what === 'string' && { what: object.what }),
    isEmpty: false,
  }
  definition.isEmpty = [definition.files, definition.any, definition.all, definition.not].every((list) => {
    return !list.length
  })
  if (definition.isEmpty && !problems.length) {
    problems.push('says none of files, any, all and not, so it has no path.')
  }
  return { definition, problems }
}
