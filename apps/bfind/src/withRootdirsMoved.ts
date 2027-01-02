import type { GivenOption } from '@bemoje/cli/GivenOption'
import type { ICommand } from '@bemoje/cli/ICommand'
import { RENAMED_INDEX_FLAGS } from './RENAMED_INDEX_FLAGS'
import type { cli as bfind } from './cli'
import { cutAtBars } from './util/cutAtBars'
import { defaultsKeyOf } from '@bemoje/cli-config/defaultsKeyOf'
import { getCommandOptions } from '@bemoje/cli/getCommandOptions'
import { givenArgumentsOf } from '@bemoje/cli/givenArgumentsOf'
import { globReadAsText } from './globReadAsText'
import { hasStarOrQuestionMark } from './util/hasStarOrQuestionMark'
import { isEqual } from 'es-toolkit/predicate/isEqual'
import { isPlainObject } from 'es-toolkit/predicate/isPlainObject'
import { isStringArray } from '@bemoje/is/isStringArray'
import { joinWords } from '@bemoje/cli-config/joinWords'
import { mapValues } from 'es-toolkit/object/mapValues'
import { movedIndexWords } from './movedIndexWords'
import { omit } from 'es-toolkit/object/omit'
import { readOptions } from '@bemoje/cli/readOptions'
import { splitIfReadable } from './util/splitIfReadable'
import { toError } from '@bemoje/fn/toError'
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
  const moved = withoutHome(movedPart(part), partOf(presets, key), cli)
  return {
    ...content,
    ...(Object.hasOwn(content, 'rootdirs') && { rootdirs: movedIncludes(content.rootdirs) }),
    ...(content.presets !== undefined && { presets }),
    ...(isPlainObject(content.defaults) &&
      isPlainObject((content.defaults as Content)[key]) && {
        defaults: { ...(content.defaults as Content), [key]: moved },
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
    ...(isStringArray(ignore) && { ignore: ignore.map(globReadAsText) }),
  }
}

// what is no list stays as it is, for the check of the config to tell of
function movedIncludes(includes: unknown): unknown {
  return isStringArray(includes) ? movedIndexWords(['--include', ...includes]).slice(1) : includes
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

// A word without an option that has no `*` or `?` was found as it is written
function movedSearchWords(line: string, search: ICommand): string {
  const words = splitIfReadable(line)
  if (!words) {
    return line
  }
  const { given, args, errors } = readOptions(words, getCommandOptions(search))
  const isOfBefore = given.some(({ option }) => {
    return !!option.action
  })
  const now = args.map((word) => {
    return hasStarOrQuestionMark(word) ? word : cutAtBars(word).join('[|]')
  })
  if (errors.length || isOfBefore || isEqual(now, args)) {
    return line
  }
  const entries: GivenOption[] = [...givenArgumentsOf(search, now), ...given]
  return joinWords(writeOptionWords(entries, { longNames: true }))
}

// A default preset that named root directories had them in place of the home
// directory, which its includes are now added to: the list is the config's own,
// and empty
function withoutHome(part: Content, lines: Content, cli: typeof bfind): Content {
  const { presets: names } = part
  if (part.include !== undefined || !isStringArray(names)) {
    return part
  }
  const { read, expand } = cli.plugins.config
    .presetsOf(cli.commands.index)
    .ofLines(lines as Record<string, string>)
  try {
    const given = expand(read('The default of --presets', joinWords(['--presets', ...names])))
    const isIncluding = given.some(({ option }) => {
      return option.long === 'include'
    })
    return isIncluding ? { ...part, include: [] } : part
  } catch (error) {
    // one that cannot be read is told of where the config is checked
    toError(error)
    return part
  }
}
