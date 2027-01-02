import type { ListedMistake } from '../mistakes/ListedMistake'
import type { PresetView } from './PresetView'
import { defaultNamesError } from './defaultNamesError'
import { presetsOptionOf } from './presetsOptionOf'

/**
 * Lists each default of `--presets` in the config that names a preset the command does not have, with the runs that it
 * stops.
 */
export function defaultMistakesOfViews(views: readonly PresetView[]): ListedMistake[] {
  return views.flatMap((view) => {
    const message = defaultErrorOf(view)
    return message ? [{ place: ['defaults', view.key, 'presets'], message, stops: stopsOf(view) }] : []
  })
}

function defaultErrorOf({ command, lines, namesByDefault }: PresetView): string | undefined {
  const option = presetsOptionOf(command)
  const naming = { option, rawName: '--presets', isNegated: false, values: [...namesByDefault] }
  return defaultNamesError(naming, Object.keys(lines))
}

// a command that checks all its presets checks the default of `--presets` each
// time it runs
function stopsOf({ key, isParsingAll }: PresetView): string {
  return isParsingAll ? key : `${key} when no preset is named`
}
