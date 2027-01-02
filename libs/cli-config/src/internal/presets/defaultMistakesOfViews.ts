import type { ListedMistake } from '../mistakes/ListedMistake'
import type { PresetView } from './PresetView'
import { defaultNamesProblem } from './defaultNamesProblem'
import { presetsOptionOf } from './presetsOptionOf'

/** Each default of `--presets` that names what a command has no preset of, with what it stops. */
export function defaultMistakesOfViews(views: readonly PresetView[]): ListedMistake[] {
  return views.flatMap((view) => {
    const problem = problemOfDefault(view)
    return problem ? [{ place: ['defaults', view.key, 'presets'], problem, stops: stopsOf(view) }] : []
  })
}

function problemOfDefault({ command, lines, namesByDefault }: PresetView): string | undefined {
  const option = presetsOptionOf(command)
  const naming = { option, rawName: '--presets', isNegated: false, values: [...namesByDefault] }
  return defaultNamesProblem(naming, Object.keys(lines))
}

// every run of a command that reads all presets reads its default
function stopsOf({ key, isReadingAll }: PresetView): string {
  return isReadingAll ? key : `${key} when no preset is named`
}
