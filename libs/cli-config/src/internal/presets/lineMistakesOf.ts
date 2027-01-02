import type { PresetStore } from './PresetStore'
import type { ListedMistake } from '../mistakes/ListedMistake'
import type { PresetView } from './PresetView'
import { groupBy } from 'es-toolkit/array/groupBy'
import { namedThrough } from './namedThrough'
import { optionsOfPreset } from './optionsOfPreset'
import { presetNamesIn } from './presetNamesIn'
import { presetOptionsOf } from './presetOptionsOf'
import { parsePresetLine } from './parsePresetLine'
import { toError } from '@bemoje/fn/toError'
import { uniqBy } from 'es-toolkit/array/uniqBy'

// a preset with the command it is saved for, and a view for each command that
// can use it
type Preset = { commandKey: string; name: string; views: PresetView[] }

type Failure = { view: PresetView; message: string }

type ErrorOf = (view: PresetView, name: string) => string | undefined

const ONLY_NAMED = 'only a command line that names it'

/**
 * Lists each preset that cannot be parsed or that names itself, and each preset with a value that the app does not
 * allow. Each mistake says which runs it stops.
 */
export function lineMistakesOf({ settings }: PresetStore, views: readonly PresetView[]): ListedMistake[] {
  const presets = presetsIn(views)
  const unparsable = [lineErrorOf, circleErrorOf].flatMap((errorOf) => {
    return presets.flatMap((preset) => {
      return unparsableMistakesOf(preset, errorOf)
    })
  })
  const ofInvalidValues = presets.flatMap((preset) => {
    return invalidValueMistakesOf(preset, settings.assertValues)
  })
  // when one preset of a circle cannot be parsed, the others fail with its
  // message. That message is listed once
  const once = uniqBy(unparsable, ({ place: [, commandKey], message }) => {
    return `${commandKey}\n${message}`
  })
  return [...once, ...ofInvalidValues]
}

function presetsIn(views: readonly PresetView[]): Preset[] {
  const presets = new Map<string, Preset>()
  for (const view of views) {
    for (const name of Object.keys(view.lines)) {
      const commandKey = view.commandKeys[name]
      const id = `${commandKey}\n${name}`
      const preset = presets.get(id) ?? { commandKey, name, views: [] }
      preset.views.push(view)
      presets.set(id, preset)
    }
  }
  return [...presets.values()]
}

function lineErrorOf(view: PresetView, name: string): string | undefined {
  return thrownBy(() => {
    parsePresetLine(view, `The preset ${name}`, view.lines[name])
  })
}

// this is about a preset that names itself, also through other presets
function circleErrorOf(view: PresetView, name: string): string | undefined {
  const named = presetNamesIn(view.lines[name], presetOptionsOf(view.command))
  return namedThrough(view, named).has(name)
    ? thrownBy(() => {
        optionsOfPreset(view, name)
      })
    : undefined
}

// A preset can have an option that only some of its commands have. That is no
// mistake when no run is stopped by it: the other commands give an error when
// the preset is typed
function unparsableMistakesOf({ commandKey, name, views }: Preset, errorOf: ErrorOf): ListedMistake[] {
  const failures = failuresOf(views, (view) => {
    return errorOf(view, name)
  })
  const stopped = failures.filter(({ view }) => {
    return view.isParsingAll || isNamedByDefault(view, name)
  })
  if (!stopped.length && failures.length < views.length) {
    return []
  }
  const listed = stopped.length ? stopped : failures.slice(0, 1)
  return byMessage(listed).map(([message, ofMessage]) => {
    const stops = stopped.length ? stopsByParsing(ofMessage) : ONLY_NAMED
    return { place: ['presets', commandKey, name], message, stops }
  })
}

// this asks the app about the values, on each command that can parse the line
function invalidValueMistakesOf(
  { commandKey, name, views }: Preset,
  assertValues: PresetStore['settings']['assertValues']
): ListedMistake[] {
  const failures = failuresOf(views, (view) => {
    return lineErrorOf(view, name) === undefined
      ? thrownBy(() => {
          assertValues?.(parsePresetLine(view, `The preset ${name}`, view.lines[name]), view.command)
        })
      : undefined
  })
  return byMessage(failures).map(([message, ofMessage]) => {
    const named = ofMessage.filter(({ view }) => {
      return isNamedByDefault(view, name)
    })
    const stops = named.length ? `${stopsByDefault(named)}, and a command line that names it` : ONLY_NAMED
    return { place: ['presets', commandKey, name], message, stops }
  })
}

// whether the preset is in use when the user names none, also through another
// preset
function isNamedByDefault(view: PresetView, name: string): boolean {
  return namedThrough(view, view.namesByDefault).has(name)
}

function stopsByParsing(failures: readonly Failure[]): string {
  const everyRun = failures.filter(({ view }) => {
    return view.isParsingAll
  })
  const unnamed = failures.filter(({ view }) => {
    return !view.isParsingAll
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

function failuresOf(views: readonly PresetView[], errorOf: (view: PresetView) => string | undefined): Failure[] {
  return views.flatMap((view) => {
    const message = errorOf(view)
    return message === undefined ? [] : [{ view, message }]
  })
}

function byMessage(failures: readonly Failure[]): [string, Failure[]][] {
  return Object.entries(
    groupBy(failures, ({ message }) => {
      return message
    })
  )
}

function thrownBy(parse: () => unknown): string | undefined {
  try {
    parse()
    return undefined
  } catch (error) {
    return toError(error).message
  }
}
