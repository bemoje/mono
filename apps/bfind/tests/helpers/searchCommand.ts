import { Command } from '@bemoje/cli/Command'
import type { Option } from '@bemoje/cli/Option'
import { addPresetOptions } from '@bemoje/cli-config/addPresetOptions'
import { addSearchOptions } from '../../src/actions/search/addSearchOptions'
import { presets } from '../../src/presets'

/**
 * The options that the prompt of a search reads, those that name presets among them. It reads the config, so the
 * test keeps its app data in a temp directory.
 */
export function promptOptions(): Option[] {
  const command = addPresetOptions(addSearchOptions(new Command('search')), presets)
  return command.options.filter((option) => {
    return !option.builtin && option.name !== 'savePreset'
  })
}
