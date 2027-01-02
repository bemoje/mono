import type { ICommand } from '../../types/ICommand'
import type { Option } from '../../types/Option'
import type { OptionOverride } from '../../types/OptionOverride'
import { collectFromRoot } from '../commands/collectFromRoot'

/**
 * Gives an option as it is on a command, with the changes that are made by overrides on the commands above it and on
 * the command itself. The change that is nearest to the command wins.
 *
 * An option without overrides is given back as it is, and so is a built-in option, which has none.
 */
export function applyOverrides(option: Option, cmd: ICommand): Option {
  if (option.builtin) {
    return option
  }
  return collectFromRoot(cmd, ({ optionOverrides }) => {
    return optionOverrides ?? []
  })
    .filter(({ name }) => {
      return name === option.name
    })
    .reduce(withChanges, option)
}

// the description of the old default does not describe the new one
function withChanges(option: Option, { changes }: OptionOverride): Option {
  const ofDefaultBefore = changes.defaultValue === undefined ? {} : { defaultValueDescription: undefined }
  return { ...option, ...ofDefaultBefore, ...changes }
}
