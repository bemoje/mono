import type { TagGlobs } from './types/TagGlobs'
import type { TagQuery } from './types/TagQuery'
import type { Tags } from './types/Tags'
import { compileTags } from './internal/compileTags'

type Globs = { include: string[]; exclude: string[] }

/**
 * The globs of a query as the tags write them, for a tool's config that takes patterns only (ESLint's `files` and
 * `ignores`, vitest's `include` and `exclude`): no glob is made, those written are put together. A tag has the globs of
 * its `files` (its `!` globs as excludes, after the others), those of the tags of its `any`, and the globs of the tags
 * of its `not` as excludes; a query those of an argument or an `or`, and of each `!name` as excludes. Where nothing is
 * taken, every path is (`**`). There are no globs for an `all` or an `and` (the files of two tags at once), for an
 * `!` glob that a later glob takes back from, and for a part of an `any` or an `or` that leaves out with `!` what
 * another part takes: the value says which. Then declare a tag that says the files with globs.
 *
 * @example
 * ```ts
 * globsOf(tags, 'code', '!ignored') // { ok: true, include: ['**\/*.ts', '**\/*.js'], exclude: ['**\/node_modules/**'] }
 * globsOf(tags, 'ts', 'lib') // { ok: false, reason: '"ts" and "lib" both have to match, which globs do not say.' }
 * ```
 */
export function globsOf<Name extends string>(tags: Tags<Name>, ...args: TagQuery<NoInfer<Name>>[]): TagGlobs {
  const query: readonly TagQuery[] = args
  const { byName } = compileTags(tags)
  const ofTag = (name: string): Globs | string => {
    const definition = byName.get(name)?.definition
    if (!definition) {
      return { include: [], exclude: [] }
    }
    const { files, any, all, not } = definition
    if (all.length) {
      return `${name} has all, which globs do not say.`
    }
    const firstOut = files.findIndex((glob) => {
      return glob.startsWith('!')
    })
    if (
      firstOut >= 0 &&
      files.slice(firstOut).some((glob) => {
        return !glob.startsWith('!')
      })
    ) {
      return `${name} takes a path back after a ! glob, which a list to take and a list to leave out do not say.`
    }
    const at = firstOut < 0 ? files.length : firstOut
    const own = {
      include: files.slice(0, at),
      exclude: files.slice(at).map((glob) => {
        return glob.slice(1)
      }),
    }
    const taken =
      files.length || any.length ? union([own, ...any.map(ofTag)], name) : { include: ['**'], exclude: [] }
    return without(taken, not, `${name}: not`)
  }
  const without = (taken: Globs | string, names: string[], where: string): Globs | string => {
    if (typeof taken === 'string') {
      return taken
    }
    const exclude = [...taken.exclude]
    for (const name of names) {
      const left = ofTag(name)
      if (typeof left === 'string') {
        return left
      }
      if (left.exclude.length) {
        return `${where} ${name}: ${name} has a ! glob, so leaving it out would take paths back.`
      }
      exclude.push(...left.include)
    }
    return { include: taken.include, exclude }
  }
  const ofArg = (arg: TagQuery): Globs | string => {
    if (typeof arg !== 'string') {
      return 'or' in arg
        ? union(arg.or.map(ofArg), 'or')
        : 'and is the files of two tags at once, which globs do not say.'
    }
    return arg.startsWith('!') ? `${arg} is a ! only at the top of a query.` : ofTag(arg)
  }

  const isOut = (arg: TagQuery) => {
    return typeof arg === 'string' && arg.startsWith('!')
  }
  const positive = query.filter((arg) => {
    return !isOut(arg)
  })
  if (positive.length > 1) {
    const named = positive
      .map((arg) => {
        return JSON.stringify(arg)
      })
      .join(' and ')
    return { ok: false, reason: `${named} both have to match, which globs do not say.` }
  }
  const taken = positive.length ? ofArg(positive[0]) : { include: ['**'], exclude: [] }
  const left = query.filter(isOut).map((arg) => {
    return (arg as string).slice(1)
  })
  const globs = without(taken, left, 'the query leaves out')
  if (typeof globs === 'string') {
    return { ok: false, reason: globs }
  }
  const include = [...new Set(globs.include)]
  return { ok: true, include, exclude: include.length ? [...new Set(globs.exclude)] : [] }
}

/** The globs of parts that any of them takes: when more than one takes paths, none may leave out with a `!` glob. */
function union(parts: (Globs | string)[], name: string): Globs | string {
  const reason = parts.find((part) => {
    return typeof part === 'string'
  })
  if (reason !== undefined) {
    return reason
  }
  const taking = (parts as Globs[]).filter((part) => {
    return part.include.length
  })
  return taking.length > 1 &&
    taking.some((part) => {
      return part.exclude.length
    })
    ? `${name}: one part leaves out with a ! glob what another may take, which globs do not say.`
    : {
        include: taking.flatMap((part) => {
          return part.include
        }),
        exclude: taking.flatMap((part) => {
          return part.exclude
        }),
      }
}
