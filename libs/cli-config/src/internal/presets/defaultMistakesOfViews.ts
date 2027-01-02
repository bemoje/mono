import type { ListedMistake } from '../mistakes/ListedMistake'
import type { PresetView } from './PresetView'
import { defaultNamesError } from './defaultNamesError'
import { presetsOptionOf } from './presetsOptionOf'

/** Each default of `--presets` that names what a command has no preset of, with what it stops. */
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

// every run of a command that reads all presets reads its default
function stopsOf({ key, isParsingAll }: PresetView): string {
  return isParsingAll ? key : `${key} when no preset is named`
}
