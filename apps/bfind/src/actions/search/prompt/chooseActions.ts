import type { SearchAction } from './SearchAction'
import { countOf } from '../../../util/countOf'
import { isCancel } from '@clack/prompts'
import { log } from '@clack/prompts'
import { multiselect } from '@clack/prompts'

// The actions of a group exclude each other. Its name is how the group is
// called where two of it are chosen
const GROUPS = [
  { id: 'clipboard', name: 'clipboard' },
  { id: 'open', name: 'ones that open' },
] as const

type ActionGroup = (typeof GROUPS)[number]['id']

type OfferedAction = { value: SearchAction; label: string; group?: ActionGroup; maxFiles?: number }

const ACTIONS: readonly OfferedAction[] = [
  { value: 'copyPaths', label: 'Copy the paths to the clipboard', group: 'clipboard' },
  { value: 'copyCommand', label: 'Copy the command of the search to the clipboard', group: 'clipboard' },
  { value: 'savePreset', label: 'Save the search as a preset' },
  { value: 'print', label: 'Print the paths' },
  { value: 'openInEditor', label: 'Open in the text editor', group: 'open', maxFiles: 25 },
  { value: 'openWithDefaultApp', label: 'Open each with the default app of its type', group: 'open', maxFiles: 3 },
]

/**
 * Why the actions cannot be done with `count` files: more than one of the clipboard or that open the files, or one
 * that opens more files than it may. Nothing when they can.
 */
export function actionsProblem(actions: readonly SearchAction[], count: number): string | undefined {
  const chosen = ACTIONS.filter((action) => {
    return actions.includes(action.value)
  })
  const crowded = GROUPS.find((group) => {
    return (
      chosen.filter((action) => {
        return action.group === group.id
      }).length > 1
    )
  })
  if (crowded) {
    return `Choose one action of the ${crowded.name} at most.`
  }
  const over = chosen.find((action) => {
    return !canBeDoneWith(action, count)
  })
  return over && `${over.label}: at most ${over.maxFiles} files.`
}

/**
 * Asks which actions to do with `count` files, until they can be done, with `preselected` chosen already. An action
 * that opens more files than it may is disabled. Nothing when the user cancels.
 */
export async function chooseActions(
  count: number,
  preselected: readonly SearchAction[] = []
): Promise<SearchAction[] | undefined> {
  const offered = new Set(
    ACTIONS.filter((action) => {
      return canBeDoneWith(action, count)
    }).map((action) => {
      return action.value
    })
  )
  const chosen = await multiselect({
    message: `What to do with ${countOf(count, 'file')}?`,
    options: ACTIONS.map((action) => {
      return {
        value: action.value,
        label: action.label,
        disabled: !canBeDoneWith(action, count),
        hint: action.maxFiles === undefined ? undefined : `at most ${action.maxFiles} files`,
      }
    }),
    initialValues: preselected.filter((value) => {
      return offered.has(value)
    }),
    required: true,
  })
  if (isCancel(chosen)) {
    return
  }
  const problem = actionsProblem(chosen, count)
  if (!problem) {
    return chosen
  }
  log.warn(problem)
  return chooseActions(count, chosen)
}

function canBeDoneWith(action: OfferedAction, count: number): boolean {
  return action.maxFiles === undefined || count <= action.maxFiles
}
