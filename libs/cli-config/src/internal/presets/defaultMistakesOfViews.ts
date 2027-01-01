import type { ListedMistake } from '../mistakes/ListedMistake'
import type { PresetView } from './PresetView'
import { defaultNamesProblem } from './defaultNamesProblem'
import { groupBy } from 'es-toolkit/array/groupBy'
import { presetsOptionOf } from './presetsOptionOf'

/** Each default of `--presets` that names what a command has no preset of, with what it stops. */
export function defaultMistakesOfViews(views: readonly PresetView[]): ListedMistake[] {
  const failures = views.flatMap((view) => {
    const problem = problemOfDefault(view)
    // there is a default where there is a problem of one
    return problem ? [{ view, problem, key: view.byDefault!.key }] : []
  })
  return Object.entries(
    groupBy(failures, ({ key }) => {
      return key
    })
  ).map(([key, ofPart]) => {
    return { place: ['defaults', key, 'presets'], problem: ofPart[0].problem, stops: stopsOf(ofPart) }
  })
}

function problemOfDefault({ command, lines, byDefault }: PresetView): string | undefined {
  if (!byDefault) {
    return undefined
  }
  const option = presetsOptionOf(command)
  const naming = { option, rawName: '--presets', isNegated: false, values: [...byDefault.names] }
  return defaultNamesProblem(naming, Object.keys(lines))
}

// every run of a command that reads all presets reads its default
function stopsOf(failures: readonly { view: PresetView }[]): string {
  const keysOf = (isReadingAll: boolean) => {
    return failures
      .filter(({ view }) => {
        return view.isReadingAll === isReadingAll
      })
      .map(({ view }) => {
        return view.key
      })
      .join(', ')
  }
  const [everyRun, unnamed] = [keysOf(true), keysOf(false)]
  return [everyRun, unnamed && `${unnamed} when no preset is named`].filter(Boolean).join(', ')
}
