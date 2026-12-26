import { autocomplete } from '@clack/prompts'
import { hasInName } from './hasInName'
// Not isCancel of @bemoje/prompt: that one is for the prompts of that lib, and does not know the cancel of this one
import { isCancel } from '@clack/prompts'
import upath from 'upath'

/**
 * Asks which repo to open: typing narrows the list by name.
 *
 * @returns Undefined when none was chosen.
 */
export async function promptRepo(dirpaths: readonly string[], search = ''): Promise<string | undefined> {
  const picked = await autocomplete({
    message: 'Open a repo',
    placeholder: 'Type to search...',
    initialUserInput: search,
    options: toOptions(dirpaths),
    filter: (text, option) => {
      return hasInName(option.value, text)
    },
    // Enter with no match picks nothing, which would end the prompt without a word
    validate: (dirpath) => {
      return dirpath ? undefined : 'Change the search to pick a repo, or leave with esc.'
    },
  })
  return isCancel(picked) ? undefined : picked
}

/** The path is shown for the repo under the cursor, and always for repos of the same name. */
function toOptions(dirpaths: readonly string[]) {
  const names = dirpaths.map((dirpath) => {
    return upath.basename(dirpath)
  })
  return dirpaths.map((dirpath, index) => {
    const name = names[index]
    const isNameShared = names.indexOf(name) !== names.lastIndexOf(name)
    return isNameShared
      ? { value: dirpath, label: `${name} (${dirpath})` }
      : { value: dirpath, label: name, hint: dirpath }
  })
}
