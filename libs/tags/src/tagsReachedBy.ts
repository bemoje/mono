import type { TagQuery } from './types/TagQuery'
import type { Tags } from './types/Tags'
import { compileTags } from './internal/compileTags'

/**
 * Every tag that a query depends on: those it names, and those their definitions are made of, however deep
 * (through `'any'`, `'all'` and `'not'`), each once, in the order they are reached. With it a caller knows which
 * facts decide what a query selects, such as the file a tag of a function is read from.
 */
export function tagsReachedBy<Name extends string>(tags: Tags<Name>, ...query: TagQuery<NoInfer<Name>>[]): Name[] {
  const { byName } = compileTags(tags)
  const reached = new Set<string>()
  const reach = (name: string) => {
    if (reached.has(name) || !tags.names.includes(name as Name)) {
      return
    }
    reached.add(name)
    const definition = byName.get(name)?.definition
    if (definition) {
      ;[...definition.any, ...definition.all, ...definition.not].forEach(reach)
    }
  }
  const visit = (arg: TagQuery): void => {
    if (typeof arg === 'string') {
      reach(arg.startsWith('!') ? arg.slice(1) : arg)
    } else {
      ;('or' in arg ? arg.or : arg.and).forEach(visit)
    }
  }
  query.forEach(visit)
  return [...reached] as Name[]
}
