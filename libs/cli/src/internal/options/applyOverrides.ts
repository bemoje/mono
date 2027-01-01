import type { ICommand } from '../../types/ICommand'
import type { Option } from '../../types/Option'
import type { OptionOverride } from '../../types/OptionOverride'
import { getCommandAndAncestors } from '../../getCommandAndAncestors'

/**
 * The option as it holds on the command: as the overrides of the commands above it and then its own leave it, so the
 * nearest wins. The option itself when there are none, as for a built-in one.
 */
export function applyOverrides(option: Option, cmd: ICommand): Option {
  if (option.builtin) {
    return option
  }
  return getCommandAndAncestors(cmd)
    .reverse()
    .flatMap(({ optionOverrides }) => {
      return optionOverrides ?? []
    })
    .filter(({ name }) => {
      return name === option.name
    })
    .reduce(withChanges, option)
}

// what was said of the default before says nothing of the new one
function withChanges(option: Option, { changes }: OptionOverride): Option {
  const ofDefaultBefore = changes.defaultValue === undefined ? {} : { defaultValueDescription: undefined }
  return { ...option, ...ofDefaultBefore, ...changes }
}
