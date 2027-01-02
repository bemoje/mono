import type { ICommand } from '@bemoje/cli/ICommand'
import { RENAMED_INDEX_FLAGS } from './RENAMED_INDEX_FLAGS'
import type { cli as bfind } from './cli'
import { cutAtBars } from './util/cutAtBars'
import { defaultsKeyOf } from '@bemoje/cli-config/defaultsKeyOf'
import { getCommandOptions } from '@bemoje/cli/getCommandOptions'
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
import { parseOptions } from '@bemoje/cli/parseOptions'
import { splitIfReadable } from './util/splitIfReadable'
import { toArgv } from '@bemoje/cli/toArgv'

// The settings of the root directories in earlier versions, each with two
// names: the name as a default of `bfind index`, and the name at the top of the
// config. The third name is that of the option that replaces it
const NAMES = [
  { before: 'rootdirs', now: 'include', atTop: 'rootdirs' },
  { before: 'rootdirsIncludePath', now: 'includePATH', atTop: 'rootdirsIncludePATH' },
] as const

type Content = Record<string, unknown>

/**
 * Moves the root directories in a config from an earlier version to `--include`, so that the config still indexes and
 * finds the same files.
 *
 * It renames the settings in the defaults and in the presets of `bfind index`. In the globs of the index and of a
 * search, it escapes a `|` that was a plain character. A config that names no root directories is returned as it is.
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

// a setting that the config has under its new name too keeps that value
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

// a value that is not a list of texts stays as it is, and the check of the
// config lists it as a mistake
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

// this is only for presets that are saved by command. The one list of presets
// of an earlier version is moved with the other settings of the search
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

// An argument without `*` or `?` was found exactly as it was written. For an
// argument with them, every alternative meant what it means in `--glob`
function movedSearchWords(line: string, search: ICommand): string {
  const words = splitIfReadable(line)
  if (!words) {
    return line
  }
  const options = getCommandOptions(search)
  const { options: given, args, errors } = parseOptions(words, options)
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
  return joinWords(toArgv({ options: [...given, ...ofGlobs], args: now }, { longNames: true }))
}
