import { Minimatch } from 'minimatch'
import type { NormalizedDefinition } from './normalizeDefinition'
import type { TagProblem } from '../types/TagProblem'
import type { Tags } from '../types/Tags'
import findCycles from './findCycles'
import normalizeDefinition from './normalizeDefinition'

/** A tag of a set, ready to be asked: its definition, and whether its `files` take a path. Undefined has no path. */
export type CompiledTag = { definition: NormalizedDefinition; files: (path: string) => boolean } | undefined

/** A set of tags, each one ready to be asked, with what is wrong with their definitions. */
export type CompiledTags = { byName: ReadonlyMap<string, CompiledTag>; problems: TagProblem[] }

const compiled = new WeakMap<Tags<string>, CompiledTags>()

/**
 * Each tag of a set ready to be asked, once for a set: the definitions in one form (`normalizeDefinition`), the list of
 * `files` one function, read in order as a .gitignore is, and the tags that cannot be asked (a name of no tag, a cycle,
 * a tag that says nothing) tags with no path, each with a problem.
 */
export default function compileTags(tags: Tags<string>): CompiledTags {
  const done = compiled.get(tags)
  if (done) {
    return done
  }
  const problems: TagProblem[] = []
  const problem = (tag: string, text: string) => {
    return problems.push({ tag, message: `The tag ${tag} ${text}` })
  }
  const byName = new Map<string, CompiledTag>()
  for (const [name, value] of Object.entries(tags.definitions)) {
    const { definition, problems: wrong } = normalizeDefinition(value)
    wrong.forEach((text) => {
      return problem(name, text)
    })
    for (const key of ['any', 'all', 'not'] as const) {
      for (const other of definition[key].filter((other) => {
        return !Object.hasOwn(tags.definitions, other)
      })) {
        problem(name, `names ${other} in ${key}, which is no tag: it has no path.`)
      }
    }
    byName.set(name, definition.isEmpty ? undefined : { definition, files: filesOf(definition.files) })
  }
  const edges = new Map(
    [...byName].map(([name, tag]) => {
      return [name, tag ? [...tag.definition.any, ...tag.definition.all, ...tag.definition.not] : []]
    })
  )
  for (const cycle of findCycles(edges)) {
    problem(
      cycle[0],
      `is made of itself, through ${[...cycle, cycle[0]].join(' -> ')}: each tag of it has no path.`
    )
    cycle.forEach((name) => {
      return byName.set(name, undefined)
    })
  }
  const result = { byName, problems }
  compiled.set(tags, result)
  return result
}

/** A list of globs as one, read in order: the last glob that matches decides, and a `!` glob says no. */
function filesOf(globs: string[]): (path: string) => boolean {
  const tests = globs.map((glob) => {
    const isIn = !glob.startsWith('!')
    const matcher = new Minimatch(isIn ? glob : glob.slice(1), { dot: true })
    return {
      isIn,
      matches: (path: string) => {
        return matcher.match(path)
      },
    }
  })
  return (path) => {
    return tests.reduce((isIn, test) => {
      return test.matches(path) ? test.isIn : isIn
    }, false)
  }
}
