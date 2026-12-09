import { isCancel } from '@clack/prompts'
import { log } from '@clack/prompts'
import { multiselect } from '@clack/prompts'

/** What can be done with the files selected in the prompt of the search. */
export type SearchAction = 'copyPaths' | 'copyCommand' | 'print' | 'openInEditor' | 'openWithDefaultApp'

const ACTIONS: { value: SearchAction; label: string; group?: 'clipboard' | 'open'; max?: number }[] = [
  { value: 'copyPaths', label: 'Copy the paths to the clipboard', group: 'clipboard' },
  { value: 'copyCommand', label: 'Copy the command of the search to the clipboard', group: 'clipboard' },
  { value: 'print', label: 'Print the paths' },
  { value: 'openInEditor', label: 'Open in the text editor', group: 'open', max: 25 },
  { value: 'openWithDefaultApp', label: 'Open each with the default app of its type', group: 'open', max: 3 },
]

/**
 * Asks which actions to do with `count` files, any number of them but one of the clipboard and one that opens the
 * files at most: until those are kept to. An action that opens more files than it may is disabled. Nothing when the
 * user cancels.
 */
export async function chooseActions(count: number): Promise<SearchAction[] | undefined> {
  let initialValues: SearchAction[] = []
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
    const twice = (['clipboard', 'open'] as const).find((group) => {
      return ACTIONS.filter((action) => action.group === group && chosen.includes(action.value)).length > 1
    })
    if (!twice) {
      return chosen
    }
    log.warn(`Choose one action of the ${twice === 'open' ? 'ones that open' : 'clipboard'} at most.`)
    initialValues = chosen
  }
}
