import type { CommandWithDefaults } from '../defaults/CommandWithDefaults'
import type { ConfigMistake } from '../../types/ConfigMistake'

/**
 * The mistake, which for a default of `--presets` in the part of a command without the option also says in which parts
 * below it may be.
 */
export function withHolderOfPresets(
  mistake: ConfigMistake,
  commands: ReadonlyMap<string, CommandWithDefaults>
): ConfigMistake {
  const { place, problem } = mistake
  const [setting, key, name] = place
  if (setting !== 'defaults' || name !== 'presets' || hasPresetsOption(commands.get(key))) {
    return mistake
  }
  const holders = [...commands].flatMap(([below, command]) => {
    return below.startsWith(`${key} `) && hasPresetsOption(command) ? [below] : []
  })
  return holders.length ? { place, problem: `${problem}. Set it in the part of: ${holders.join(', ')}` } : mistake
}

function hasPresetsOption(command: CommandWithDefaults | undefined): boolean {
  return !!command?.options.some(({ long }) => {
    return long === 'presets'
  })
}
