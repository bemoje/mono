import type { ConfigPlugin } from '@bemoje/cli-config/ConfigPlugin'
import type { ICommand } from '@bemoje/cli/ICommand'
import type { ParsedOption } from '@bemoje/cli/ParsedOption'

/**
 * The options given to a build of the index with what its presets hold: those named, else those of the default of
 * `--presets`. As they are given for a command that has no config.
 */
export function expandedByPresets(cmd: ICommand, given: readonly ParsedOption[]): readonly ParsedOption[] {
  const { plugins } = cmd as ICommand & { plugins?: { config?: ConfigPlugin } }
  return plugins?.config ? plugins.config.presetsOf(cmd).expand({ options: given, args: [] }).options : given
}
