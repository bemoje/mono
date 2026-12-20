type Kind = 'array' | 'map' | 'set' | 'object'

const KIND_WORDS: { readonly [K in Kind]: string } = {
  array: 'an array',
  map: 'a Map',
  set: 'a Set',
  object: 'a plain object',
}

const OR_LIST = new Intl.ListFormat('en-GB', { type: 'disjunction' })

/**
 * Calls the function of a helper that is for the kind of the collection: an array, a Map, a Set or a plain object. Any
 * other iterable is refused, since it has a form of its own on the helper (`map.iterable`), and so is a kind the helper
 * has no function for. The overloads of the helper give the types.
 */
export function callForm(
  helper: string,
  forms: { readonly [K in Kind]?: (collection: never, ...rest: never[]) => unknown },
  collection: object,
  rest: unknown[]
): unknown {
  const kind = kindOf(collection)
  if (kind === 'iterable') {
    throw new TypeError(
      `${helper} takes ${kindsTaken(forms)}: another iterable goes to a form of its own, such as ${helper}.iterable.`
    )
  }
  const form = forms[kind]
  if (!form) {
    throw new TypeError(`${helper} does not take ${KIND_WORDS[kind]}.`)
  }
  return form(collection as never, ...(rest as never[]))
}

function kindOf(collection: object): Kind | 'iterable' {
  if (Array.isArray(collection)) {
    return 'array'
  }
  if (collection instanceof Map) {
    return 'map'
  }
  if (collection instanceof Set) {
    return 'set'
  }
  if (Symbol.iterator in collection || Symbol.asyncIterator in collection) {
    return 'iterable'
  }
  return 'object'
}

/** The kinds the helper has a function for, in words: 'an array, a Map or a plain object'. */
function kindsTaken(forms: { readonly [K in Kind]?: unknown }): string {
  const words = Object.entries(KIND_WORDS)
    .filter(([kind]) => {
      return kind in forms
    })
    .map(([, word]) => {
      return word
    })
  return OR_LIST.format(words)
}
