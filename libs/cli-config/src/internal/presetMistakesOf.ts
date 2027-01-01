import type { KeptPresets } from './KeptPresets'
import type { ListedMistake } from '../types/ListedMistake'
import type { PresetsByLines } from './PresetsByLines'
import { defaultNamesProblem } from './defaultNamesProblem'
import { defaultsKeyOf } from '../defaultsKeyOf'
import { isPlainObject } from 'es-toolkit/predicate/isPlainObject'
import { mapValues } from 'es-toolkit/object/mapValues'
import { namesOptionOf } from './namesOptionOf'
import { optionsOfPreset } from './optionsOfPreset'
import { presetNamesIn } from './presetNamesIn'
import { presetOptionsOf } from './presetOptionsOf'
import { readLineOfPreset } from './readLineOfPreset'
import { toError } from '@bemoje/fn/toError'
import { uniqBy } from 'es-toolkit/array/uniqBy'

type Problem = [name: string, problem: string]

/**
 * Each preset that cannot be read with what it names or holds a value that the command refuses, and a default of
 * `--presets` that names none, with what each stops: what names it, and for one that cannot be read every run of a
 * command that reads them all.
 */
export function presetMistakesOf(kept: KeptPresets, written: unknown): ListedMistake[] {
  // a line that is no text is a mistake of the file: its name stays
  const lines = mapValues(isPlainObject(written) ? (written as Record<string, unknown>) : {}, (line) => {
    return typeof line === 'string' ? line : ''
  })
  const presets = { command: kept.command, hintFor: kept.hintFor, lines }
  const writtenDefault = kept.writtenDefault()
  const byDefault = Array.isArray(writtenDefault) ? writtenDefault.map(String) : []
  const readByDefault = namedThrough(presets, byDefault)
  const taker = defaultsKeyOf(kept.command)
  const namedStops = (name: string): string => {
    return readByDefault.has(name)
      ? `${taker} when no preset is named, and a command line that names it`
      : 'only a command line that names it'
  }
  const unread = unreadOf(presets)
  const unreadable = uniqBy([...unread, ...circlesOf(presets)], ([, problem]) => {
    return problem
  })
  const mistakes = [
    ...unreadable.map(([name, problem]): ListedMistake => {
      return { place: ['presets', name], problem, stops: kept.readsEveryPreset ? taker : namedStops(name) }
    }),
    ...refusedOf(presets, unread, kept.assertValues).map(([name, problem]): ListedMistake => {
      return { place: ['presets', name], problem, stops: namedStops(name) }
    }),
  ]
  const naming = { option: namesOptionOf([]), rawName: '--presets', isNegated: false, values: byDefault }
  const problem = defaultNamesProblem(naming, Object.keys(lines))
  if (!problem) {
    return mistakes
  }
  const stops = kept.readsEveryPreset ? taker : `${taker} when no preset is named`
  return [...mistakes, { place: ['defaults', taker, 'presets'], problem, stops }]
}

// the names and all that their lines name, and so on
function namedThrough({ command, lines }: PresetsByLines, names: readonly string[]): ReadonlySet<string> {
  const options = presetOptionsOf(command)
  const named = new Set(names)
  // a set is also iterated over what is added to it on the way
  for (const name of named) {
    for (const next of Object.hasOwn(lines, name) ? presetNamesIn(lines[name], options) : []) {
      named.add(next)
    }
  }
  return named
}

// the lines that cannot be read
function unreadOf(presets: PresetsByLines): Problem[] {
  return Object.entries(presets.lines).flatMap(([name, line]) => {
    return problemOf(name, () => {
      return readLineOfPreset(presets, `The preset ${name}`, line)
    })
  })
}

// of the presets that name themselves
function circlesOf(presets: PresetsByLines): Problem[] {
  const options = presetOptionsOf(presets.command)
  return Object.entries(presets.lines)
    .filter(([name, line]) => {
      return namedThrough(presets, presetNamesIn(line, options)).has(name)
    })
    .flatMap(([name]) => {
      return problemOf(name, () => {
        return optionsOfPreset(presets, name)
      })
    })
}

// of the lines that can be read, by what the app refuses
function refusedOf(
  presets: PresetsByLines,
  unread: readonly Problem[],
  assertValues: KeptPresets['assertValues']
): Problem[] {
  const unreadNames = new Set(
    unread.map(([name]) => {
      return name
    })
  )
  return Object.entries(presets.lines)
    .filter(([name]) => {
      return !unreadNames.has(name)
    })
    .flatMap(([name, line]) => {
      return problemOf(name, () => {
        assertValues?.(readLineOfPreset(presets, `The preset ${name}`, line))
      })
    })
}

function problemOf(name: string, read: () => unknown): Problem[] {
  try {
    read()
    return []
  } catch (error) {
    return [[name, toError(error).message]]
  }
}
