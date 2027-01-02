import type { ICommand } from '@bemoje/cli/ICommand'
import { RENAMED_INDEX_FLAGS } from './RENAMED_INDEX_FLAGS'
import type { cli as bfind } from './cli'
import { cutAtBars } from './util/cutAtBars'
import { defaultsKeyOf } from '@bemoje/cli-config/defaultsKeyOf'
import { getCommandOptions } from '@bemoje/cli/getCommandOptions'
import { givenArgumentsOf } from '@bemoje/cli/givenArgumentsOf'
import { ignoreGlobOfBefore } from './ignoreGlobOfBefore'
import { includeGlobOfBefore } from './includeGlobOfBefore'
import { hasStarOrQuestionMark } from './util/hasStarOrQuestionMark'
import { hasWildcardInEach } from './util/hasWildcardInEach'
import { isEqual } from 'es-toolkit/predicate/isEqual'
import { isPlainObject } from 'es-toolkit/predicate/isPlainObject'
import { isStringArray } from '@bemoje/is/isStringArray'
import { joinWords } from '@bemoje/cli-config/joinWords'
import { mapValues } from 'es-toolkit/object/mapValues'
import { movedIndexWords } from './movedIndexWords'
import { omit } from 'es-toolkit/object/omit'
import { partition } from 'es-toolkit/array/partition'
import { readOptions } from '@bemoje/cli/readOptions'
import { splitIfReadable } from './util/splitIfReadable'
import { writeOptionWords } from '@bemoje/cli/writeOptionWords'

// The settings of the root directories, each with its name of now where it was
// a default of `bfind index`, and with its name at the top of the first layout
const NAMES = [
  { before: 'rootdirs', now: 'include', atTop: 'rootdirs' },
  { before: 'rootdirsIncludePath', now: 'includePATH', atTop: 'rootdirsIncludePATH' },
] as const

type Content = Record<string, unknown>

/**
 * A config that names the root directories of before, as that of now, which indexes and finds what it did: the
 * defaults of `bfind index` and the words of its presets by the names of now, and each glob in which a `|` was a
 * character written so that it still is one. One that names none is as it is.
 */
export function withRootdirsMoved(content: Content, cli: typeof bfind): Content {
  const { index, search } = cli.commands
  const key = defaultsKeyOf(index)
  const part = partOf(content.defaults, key)
  const lines = partOf(content.presets, key)
  if (!namesRootdirs(content, part, lines)) {
    return content
  }
  const presets = isPlainObject(content.presets)
    ? withSearchLinesMoved(withIndexLinesMoved(content.presets as Content, key), search)
    : content.presets
  return {
    ...content,
    ...(Object.hasOwn(content, 'rootdirs') && { rootdirs: movedIncludes(content.rootdirs) }),
    ...(content.presets !== undefined && { presets }),
    ...(isPlainObject(content.defaults) &&
      isPlainObject((content.defaults as Content)[key]) && {
        defaults: { ...(content.defaults as Content), [key]: movedPart(part) },
      }),
  }
}

function partOf(value: unknown, key: string): Content {
  const part = isPlainObject(value) ? (value as Content)[key] : undefined
  return isPlainObject(part) ? (part as Content) : {}
}

function namesRootdirs(content: Content, part: Content, lines: Content): boolean {
  const isNamed = NAMES.some(({ before, atTop }) => {
    return Object.hasOwn(content, atTop) || Object.hasOwn(part, before)
  })
  return (
    isNamed ||
    Object.values(lines).some((line) => {
      const words = typeof line === 'string' ? splitIfReadable(line) : undefined
      return !!words?.some((word) => {
        return Object.hasOwn(RENAMED_INDEX_FLAGS, word.split('=')[0])
      })
    })
  )
}

// one that has the name of now too has said what holds
function movedPart(part: Content): Content {
  const renamed = NAMES.filter(({ before }) => {
    return Object.hasOwn(part, before)
  }).map(({ before, now }) => {
    return [now, now === 'include' ? movedIncludes(part[before]) : part[before]]
  })
  const { ignore } = part
  return {
    ...Object.fromEntries(renamed),
    ...omit(
      part,
      NAMES.map(({ before }) => {
        return before
      })
    ),
    ...(isStringArray(ignore) && { ignore: ignore.map(ignoreGlobOfBefore) }),
  }
}

// what is no list stays as it is, for the check of the config to tell of
function movedIncludes(includes: unknown): unknown {
  return isStringArray(includes) ? includes.map(includeGlobOfBefore) : includes
}

function withIndexLinesMoved(presets: Content, key: string): Content {
  const lines = presets[key]
  if (!isPlainObject(lines)) {
    return presets
  }
  const moved = mapValues(lines as Content, (line) => {
    const words = typeof line === 'string' ? splitIfReadable(line) : undefined
    const now = words && movedIndexWords(words)
    return now && !isEqual(now, words) ? joinWords(now) : line
  })
  return { ...presets, [key]: moved }
}

// Only of presets that are kept by command: those of the one list of before are
// moved as the lines of a search of before are
function withSearchLinesMoved(presets: Content, search: ICommand): Content {
  const key = defaultsKeyOf(search)
  const lines = presets[key]
  if (!isPlainObject(lines)) {
    return presets
  }
  const moved = mapValues(lines as Content, (line) => {
    return typeof line === 'string' ? movedSearchWords(line, search) : line
  })
  return { ...presets, [key]: moved }
}

// A word without an option that has no `*` or `?` was found as it is written,
// and `--glob` read every alternative of one that has
function movedSearchWords(line: string, search: ICommand): string {
  const words = splitIfReadable(line)
  if (!words) {
    return line
  }
  const options = getCommandOptions(search)
  const { given, args, errors } = readOptions(words, options)
  const isOfBefore = given.some(({ option }) => {
    return !!option.action
  })
  const [globs, others] = partition(args, (word) => {
    return hasStarOrQuestionMark(word) && !hasWildcardInEach(word)
  })
  const now = others.map((word) => {
    return hasStarOrQuestionMark(word) ? word : cutAtBars(word).join('[|]')
  })
  if (errors.length || isOfBefore || isEqual(now, args)) {
    return line
  }
  const option = options.find(({ name }) => {
    return name === 'glob'
  })!
  const ofGlobs = globs.length ? [{ option, rawName: '--glob', isNegated: false, values: globs }] : []
  return joinWords(writeOptionWords([...givenArgumentsOf(search, now), ...given, ...ofGlobs], { longNames: true }))
}
