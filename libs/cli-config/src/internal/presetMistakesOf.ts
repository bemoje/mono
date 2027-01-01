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

/**
 * Each preset that cannot be read with what it names, and a default of `--presets` that names none, with what each
 * stops: what names it, and every run of a command that reads them all.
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
  const ofLines = unreadableOf(presets).map(([name, problem]): ListedMistake => {
    const named = readByDefault.has(name)
      ? `${taker} when no preset is named, and a command line that names it`
      : 'only a command line that names it'
    return { place: ['presets', name], problem, stops: kept.readsEveryPreset ? taker : named }
  })
  const naming = { option: namesOptionOf([]), rawName: '--presets', isNegated: false, values: byDefault }
  const problem = defaultNamesProblem(naming, Object.keys(lines))
  if (!problem) {
    return ofLines
  }
  const stops = kept.readsEveryPreset ? taker : `${taker} when no preset is named`
  return [...ofLines, { place: ['defaults', taker, 'presets'], problem, stops }]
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

// the lines that cannot be read, then those that name themselves, each problem
// once
function unreadableOf(presets: PresetsByLines): [name: string, problem: string][] {
  const entries = Object.entries(presets.lines)
  const ofOwnLine = entries.flatMap(([name, line]) => {
    return problemOf(name, () => {
      return readLineOfPreset(presets, `The preset ${name}`, line)
    })
  })
  const options = presetOptionsOf(presets.command)
  const ofItself = entries
    .filter(([name, line]) => {
      return namedThrough(presets, presetNamesIn(line, options)).has(name)
    })
    .flatMap(([name]) => {
      return problemOf(name, () => {
        return optionsOfPreset(presets, name)
      })
    })
  return uniqBy([...ofOwnLine, ...ofItself], ([, problem]) => {
    return problem
  })
}

function problemOf(name: string, read: () => unknown): [name: string, problem: string][] {
  try {
    read()
    return []
  } catch (error) {
    return [[name, toError(error).message]]
  }
}
