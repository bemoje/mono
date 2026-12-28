import type { ObjectNode } from './types/ObjectNode'

/**
 * Walks an object or array in depth: each value in it, a holder before what it holds, with the path to it. Of an
 * object, the own enumerable string keys are walked. A value that is no object is a leaf, a function too.
 *
 * An object that is found at several places is walked at each. Only one that is inside itself is left out there.
 * @example
 * for (const { propertyPath, value, isLeaf } of walkObject({ a: { b: [1] } })) {
 *   // 'a', then 'a.b', then the leaf 'a.b[0]'
 * }
 */
export function* walkObject<T extends object>(root: T): Generator<ObjectNode<T>> {
  const holders: Holder[] = [holderOf(root, [], '')]
  const ancestors = new Set<unknown>([root])

  for (let holder = holders.at(-1); holder; holder = holders.at(-1)) {
    const next = holder.entries.next()
    if (next.done) {
      holders.pop()
      ancestors.delete(holder.object)
      continue
    }

    const [key, value] = next.value
    if (ancestors.has(value)) {
      continue
    }

    const node = nodeOf(root, holder, key, value)
    yield node

    if (isObject(value)) {
      holders.push(holderOf(value, node.propertyPathArray, node.propertyPath))
      ancestors.add(value)
    }
  }
}

/** An object or array that is being walked: what is left of its entries, and the path to it. */
type Holder = {
  object: object
  entries: Iterator<[key: string | number, value: unknown], undefined>
  pathArray: ObjectNode['propertyPathArray']
  path: string
}

function holderOf(object: object, pathArray: Holder['pathArray'], path: string): Holder {
  return { object, entries: entriesIn(object).values(), pathArray, path }
}

function entriesIn(object: object): [string | number, unknown][] {
  return Array.isArray(object) ? Array.from(object.entries()) : Object.entries(object)
}

function nodeOf<T extends object>(root: T, holder: Holder, key: string | number, value: unknown): ObjectNode<T> {
  return {
    root,
    object: holder.object,
    key,
    value,
    propertyPathArray: [...holder.pathArray, key],
    propertyPath: holder.path + pathPart(key, holder.path === ''),
    isLeaf: !isObject(value),
    nodeType: nodeTypeOf(value),
  }
}

function pathPart(key: string | number, isFirst: boolean): string {
  if (typeof key === 'number') {
    return `[${key}]`
  }
  if (key === '' || /[.[\]]/.test(key)) {
    return `[${JSON.stringify(key)}]`
  }
  return isFirst ? key : `.${key}`
}

function nodeTypeOf(value: unknown): ObjectNode['nodeType'] {
  if (!isObject(value)) {
    return 'leaf'
  }
  return Array.isArray(value) ? 'array' : 'object'
}

function isObject(value: unknown): value is object {
  return typeof value === 'object' && value !== null
}
