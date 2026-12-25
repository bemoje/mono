type Kind = 'array' | 'map' | 'set' | 'object'

const KIND_WORDS: { readonly [K in Kind]: string } = {
  array: 'an array',
  map: 'a Map',
  set: 'a Set',
  object: 'a plain object',
}

const OR_LIST = new Intl.ListFormat('en-GB', { type: 'disjunction' })

type Forms = { readonly [K in Kind]?: (collection: never, ...rest: never[]) => unknown }

/** The helper function: it has a name, and the forms for another iterable as properties, if it has any. */
type Helper = {
  readonly name: string
  readonly iterable?: unknown
  readonly iterables?: unknown
  readonly asyncIterable?: unknown
  readonly asyncIterables?: unknown
}

/**
 * Calls the function of a helper that is for the kind of the collection: an array, a Map, a Set or a plain object. Any
 * other iterable is refused, and the message names the form of the helper for it (`map.iterable`) if it has one, and so is
 * a kind the helper has no function for. The overloads of the helper give the types.
 */
export function callForm(helper: Helper, forms: Forms, collection: object, rest: unknown[]): unknown {
  const kind = kindOf(collection)
  if (kind === 'iterable') {
    throw new TypeError(iterableRefusal(helper, forms, !(Symbol.iterator in collection)))
  }
  const form = forms[kind]
  if (!form) {
    throw new TypeError(`${helper.name} does not take ${KIND_WORDS[kind]}.`)
  }
  return form(collection as never, ...(rest as never[]))
}

function iterableRefusal(helper: Helper, forms: Forms, isAsync: boolean): string {
  const taken = kindsTaken(forms)
  const word = isAsync ? 'an async iterable' : 'an iterable'
  const formName = iterableFormName(helper, isAsync)
  return formName
    ? `${helper.name} takes ${taken}: ${word} goes to ${helper.name}.${formName}.`
    : `${helper.name} takes ${taken}, not ${word}.`
}

function iterableFormName(helper: Helper, isAsync: boolean): string | undefined {
  const names = isAsync ? (['asyncIterable', 'asyncIterables'] as const) : (['iterable', 'iterables'] as const)
  return names.find((name) => {
    return name in helper
  })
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
