import type { SearchActions } from '../searchActions'
import { countOf } from '../../../util/countOf'
import { isCancel } from '@clack/prompts'
import { log } from '@clack/prompts'
import { maxFilesToOpen } from '../openFiles'
import { multiselect } from '@clack/prompts'
import { openingLabel } from '../openFiles'

// In the order they are listed
const CHOICES = ['open', 'print', 'copyPaths', 'copyCommand'] as const

type Choice = (typeof CHOICES)[number]

/**
 * Asks what to do with `count` files, with the actions given chosen already, until they can be done together: opening
 * with the launch command of those given, else with the app of the OS. Opening more files than are opened at most is
 * disabled. Nothing when the user cancels.
 */
export async function chooseActions(
  count: number,
  preselected: SearchActions = {}
): Promise<SearchActions | undefined> {
  const launch = preselected.open ?? ''
  const chosen = await askChoices(count, launch, choicesOf(preselected))
  return chosen && actionsOf(chosen, launch)
}

function choicesOf({ open, pipe, clip }: SearchActions): Choice[] {
  const isChosen: Readonly<Record<Choice, boolean>> = {
    open: open !== undefined,
    print: !!pipe,
    copyPaths: clip === 'paths',
    copyCommand: clip === 'command',
  }
  return CHOICES.filter((choice) => {
    return isChosen[choice]
  })
}

async function askChoices(
  count: number,
  launch: string,
  preselected: readonly Choice[]
): Promise<Choice[] | undefined> {
  const maxFiles = maxFilesToOpen(launch)
  const isTooMany = count > maxFiles
  const labels: Readonly<Record<Choice, string>> = {
    open: openingLabel(launch),
    print: 'Print the paths',
    copyPaths: 'Copy the paths to the clipboard',
    copyCommand: 'Copy the command of the search to the clipboard',
  }
  const chosen = await multiselect<Choice>({
    message: `What to do with ${countOf(count, 'file')}?`,
    options: CHOICES.map((value) => {
      const isOpening = value === 'open'
      return {
        value,
        label: labels[value],
        disabled: isOpening && isTooMany,
        hint: isOpening ? `at most ${maxFiles} files` : undefined,
      }
    }),
    initialValues: preselected.filter((choice) => {
      return choice !== 'open' || !isTooMany
    }),
    required: true,
  })
  if (isCancel(chosen)) {
    return undefined
  }
  if (chosen.includes('copyPaths') && chosen.includes('copyCommand')) {
    log.warn('Choose one action of the clipboard at most.')
    return askChoices(count, launch, chosen)
  }
  return chosen
}

function actionsOf(chosen: readonly Choice[], launch: string): SearchActions {
  const actions: SearchActions = {}
  if (chosen.includes('open')) {
    actions.open = launch
  }
  if (chosen.includes('print')) {
    actions.pipe = true
  }
  if (chosen.includes('copyPaths')) {
    actions.clip = 'paths'
  }
  if (chosen.includes('copyCommand')) {
    actions.clip = 'command'
  }
  return actions
}
