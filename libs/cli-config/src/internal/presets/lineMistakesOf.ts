import type { KeptPresets } from './KeptPresets'
import type { ListedMistake } from '../mistakes/ListedMistake'
import type { PresetView } from './PresetView'
import { groupBy } from 'es-toolkit/array/groupBy'
import { namedThrough } from './namedThrough'
import { optionsOfPreset } from './optionsOfPreset'
import { presetNamesIn } from './presetNamesIn'
import { presetOptionsOf } from './presetOptionsOf'
import { readLineOfPreset } from './readLineOfPreset'
import { toError } from '@bemoje/fn/toError'
import { uniqBy } from 'es-toolkit/array/uniqBy'

// a preset of one command, with each command that has it
type Preset = { holder: string; name: string; readers: PresetView[] }

type Failure = { view: PresetView; problem: string }

type ProblemOf = (view: PresetView, name: string) => string | undefined

const ONLY_NAMED = 'only a command line that names it'

/**
 * Each preset that cannot be read with what it names, and each with a value that a command refuses, with what each
 * stops.
 */
export function lineMistakesOf({ settings }: KeptPresets, views: readonly PresetView[]): ListedMistake[] {
  const presets = presetsIn(views)
  const unreadable = [lineProblemOf, circleProblemOf].flatMap((problemOf) => {
    return presets.flatMap((preset) => {
      return unreadableMistakesOf(preset, problemOf)
    })
  })
  const refused = presets.flatMap((preset) => {
    return refusedMistakesOf(preset, settings.assertValues)
  })
  // a circle through a preset that cannot be read meets that one first
  const once = uniqBy(unreadable, ({ place: [, holder], problem }) => {
    return `${holder}\n${problem}`
  })
  return [...once, ...refused]
}

function presetsIn(views: readonly PresetView[]): Preset[] {
  const presets = new Map<string, Preset>()
  for (const view of views) {
    for (const name of Object.keys(view.lines)) {
      const holder = view.holders[name]
      const id = `${holder}\n${name}`
      const preset = presets.get(id) ?? { holder, name, readers: [] }
      preset.readers.push(view)
      presets.set(id, preset)
    }
  }
  return [...presets.values()]
}

function lineProblemOf(view: PresetView, name: string): string | undefined {
  return thrownBy(() => {
    readLineOfPreset(view, `The preset ${name}`, view.lines[name])
  })
}

// of one that names itself
function circleProblemOf(view: PresetView, name: string): string | undefined {
  const named = presetNamesIn(view.lines[name], presetOptionsOf(view.command))
  return namedThrough(view, named).has(name)
    ? thrownBy(() => {
        optionsOfPreset(view, name)
      })
    : undefined
}

// A preset that some command cannot read is no mistake where another can and
// none is stopped by it: it is the error it is when typed
function unreadableMistakesOf({ holder, name, readers }: Preset, problemOf: ProblemOf): ListedMistake[] {
  const failures = failuresOf(readers, (view) => {
    return problemOf(view, name)
  })
  const stopped = failures.filter(({ view }) => {
    return view.isReadingAll || isNamedByDefault(view, name)
  })
  if (!stopped.length && failures.length < readers.length) {
    return []
  }
  const listed = stopped.length ? stopped : failures.slice(0, 1)
  return byProblem(listed).map(([problem, ofProblem]) => {
    const stops = stopped.length ? stopsByReading(ofProblem) : ONLY_NAMED
    return { place: ['presets', holder, name], problem, stops }
  })
}

// of the commands that can read the line, by what the app refuses
function refusedMistakesOf(
  { holder, name, readers }: Preset,
  assertValues: KeptPresets['settings']['assertValues']
): ListedMistake[] {
  const failures = failuresOf(readers, (view) => {
    return lineProblemOf(view, name) === undefined
      ? thrownBy(() => {
          assertValues?.(readLineOfPreset(view, `The preset ${name}`, view.lines[name]), view.command)
        })
      : undefined
  })
  return byProblem(failures).map(([problem, ofProblem]) => {
    const named = ofProblem.filter(({ view }) => {
      return isNamedByDefault(view, name)
    })
    const stops = named.length ? `${stopsByDefault(named)}, and a command line that names it` : ONLY_NAMED
    return { place: ['presets', holder, name], problem, stops }
  })
}

// whether the default of `--presets` of the command brings the preset
function isNamedByDefault(view: PresetView, name: string): boolean {
  return namedThrough(view, view.byDefault?.names ?? []).has(name)
}

function stopsByReading(failures: readonly Failure[]): string {
  const everyRun = failures.filter(({ view }) => {
    return view.isReadingAll
  })
  const unnamed = failures.filter(({ view }) => {
    return !view.isReadingAll
  })
  if (!everyRun.length) {
    return `${stopsByDefault(unnamed)}, and a command line that names it`
  }
  return [keysOf(everyRun), ...(unnamed.length ? [stopsByDefault(unnamed)] : [])].join(', ')
}

function stopsByDefault(failures: readonly Failure[]): string {
  return `${keysOf(failures)} when no preset is named`
}

function keysOf(failures: readonly Failure[]): string {
  return failures
    .map(({ view }) => {
      return view.key
    })
    .join(', ')
}

function failuresOf(views: readonly PresetView[], problemOf: (view: PresetView) => string | undefined): Failure[] {
  return views.flatMap((view) => {
    const problem = problemOf(view)
    return problem === undefined ? [] : [{ view, problem }]
  })
}

function byProblem(failures: readonly Failure[]): [string, Failure[]][] {
  return Object.entries(
    groupBy(failures, ({ problem }) => {
      return problem
    })
  )
}

function thrownBy(read: () => unknown): string | undefined {
  try {
    read()
    return undefined
  } catch (error) {
    return toError(error).message
  }
}
