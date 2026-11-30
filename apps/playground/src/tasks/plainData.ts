/**
 * Plain data: what a task's arguments and result may be, because they cross to a worker and back (a structured clone
 * gives back exactly such a value: strings, numbers, booleans, null, undefined, arrays and plain objects of them).
 */
export type PlainData =
  | string
  | number
  | boolean
  | null
  | undefined
  | readonly PlainData[]
  | { readonly [key: string]: PlainData }

/** A task's arguments: a list of plain data. */
export type TaskArguments = readonly PlainData[]

/** A task's result: plain data, or nothing. */
export type TaskResult = PlainData | void

/**
 * Where `value` stops being plain data, as a path (`its arguments[1].onlyWhen`) and what was found there, or undefined
 * when it is plain data all through. `valueName` names the value in the message.
 */
export function findNonPlainValue(value: unknown, valueName = 'value'): string | undefined {
  // The objects on the way down to where it looks: one met again there is a cycle. One met twice side by side is not
  // (a structured clone keeps it), so they are taken off again on the way up
  const objectsOnPath = new Set<object>()
  const visit = (one: unknown, path: string): string | undefined => {
    if (typeof one !== 'object' || one === null) {
      return describeNonPlainScalar(one, path)
    }
    if (objectsOnPath.has(one)) {
      return `${path} refers back to itself`
    }
    objectsOnPath.add(one)
    const problem = objectProblem(one, path)
    objectsOnPath.delete(one)
    return problem
  }
  const objectProblem = (one: object, path: string): string | undefined => {
    if (Array.isArray(one)) {
      for (const [i, item] of one.entries()) {
        const problem = visit(item, `${path}[${i}]`)
        if (problem) {
          return problem
        }
      }
      return undefined
    }
    const prototype: unknown = Object.getPrototypeOf(one)
    if (prototype !== Object.prototype && prototype !== null) {
      const name = one.constructor?.name
      return `${path} is ${name ? `a ${name}` : 'an object of a class'}, not a plain object`
    }
    for (const [key, item] of Object.entries(one)) {
      const problem = visit(item, `${path}.${key}`)
      if (problem) {
        return problem
      }
    }
    return undefined
  }
  return visit(value, valueName)
}

/** What is wrong with a value that is no object, or undefined when it is plain data. */
function describeNonPlainScalar(one: unknown, path: string): string | undefined {
  if (one === null || one === undefined) {
    return undefined
  }
  const kind = typeof one
  if (kind === 'string' || kind === 'number' || kind === 'boolean') {
    return undefined
  }
  return `${path} is a ${kind}`
}

/** Whether `value` is plain data all through. */
export function isPlainData(value: unknown): value is PlainData {
  return findNonPlainValue(value) === undefined
}

/** Whether `value` is a list of plain data: a task's arguments as they come across to a worker. */
export function isTaskArguments(value: unknown): value is TaskArguments {
  return Array.isArray(value) && findNonPlainValue(value) === undefined
}
