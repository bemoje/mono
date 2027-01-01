import type { ICommand } from '@bemoje/cli/ICommand'
import { defaultsKeyOf } from '../../defaultsKeyOf'

/** What is said of a command that is asked for its presets and takes none. */
export function noPresetsProblem(cmd: ICommand): string {
  return `"${defaultsKeyOf(cmd)}" takes no presets.`
}
