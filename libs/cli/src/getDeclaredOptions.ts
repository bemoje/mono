import type { ICommand } from './types/ICommand'
import type { Option } from './types/Option'
import { applyOverrides } from './internal/options/applyOverrides'

/** The options added to the command, without those it inherits, each as it holds on it. */
export function getDeclaredOptions(cmd: ICommand): Option[] {
  return cmd.options.map((option) => {
    return applyOverrides(option, cmd)
  })
}
