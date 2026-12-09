import type { SearchAction } from './SearchAction'
import { isCancel } from '@clack/prompts'
import { log } from '@clack/prompts'
import { multiselect } from '@clack/prompts'

const ACTIONS: { value: SearchAction; label: string; group?: 'clipboard' | 'open'; max?: number }[] = [
  { value: 'copyPaths', label: 'Copy the paths to the clipboard', group: 'clipboard' },
  { value: 'copyCommand', label: 'Copy the command of the search to the clipboard', group: 'clipboard' },
  { value: 'print', label: 'Print the paths' },
  { value: 'openInEditor', label: 'Open in the text editor', group: 'open', max: 25 },
  { value: 'openWithDefaultApp', label: 'Open each with the default app of its type', group: 'open', max: 3 },
]

/**
 * Why the actions cannot be done with `count` files: more than one of the clipboard or that open the files, or one
 * that opens more files than it may. Nothing when they can.
 */
export function actionsProblem(actions: readonly SearchAction[], count: number): string | undefined {
  const twice = (['clipboard', 'open'] as const).find((group) => {
    return ACTIONS.filter((action) => action.group === group && actions.includes(action.value)).length > 1
  })
  if (twice) {
    return `Choose one action of the ${twice === 'open' ? 'ones that open' : 'clipboard'} at most.`
  }
  const over = ACTIONS.find((action) => actions.includes(action.value) && count > (action.max ?? Infinity))
  return over && `${over.label}: at most ${over.max} files.`
}

/**
 * Asks which actions to do with `count` files, until they can be done (`actionsProblem`), with `chosen` chosen already.
 * An action that opens more files than it may is disabled. Nothing when the user cancels.
 */
export async function chooseActions(
  count: number,
  chosen: readonly SearchAction[] = []
): Promise<SearchAction[] | undefined> {
  // Not one that is disabled
  let initialValues = chosen.filter(
    (value) => count <= (ACTIONS.find((action) => action.value === value)!.max ?? Infinity)
  )
  for (;;) {
    const chosen = await multiselect({
      message: `What to do with ${count} ${count === 1 ? 'file' : 'files'}?`,
      options: ACTIONS.map(({ value, label, max }) => {
        return {
          value,
          label,
          disabled: max !== undefined && count > max,
          hint: max === undefined ? undefined : `at most ${max} files`,
        }
      }),
      initialValues,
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
    initialValues = chosen
  }
}
