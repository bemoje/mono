import type { CommandWithDefaults } from '../defaults/CommandWithDefaults'
import type { ConfigMistake } from '../../types/ConfigMistake'

/**
 * The mistake, which for a default of `--presets` in the part of a command without the option also says in which parts
 * below it may be.
 */
export function withSectionsOfPresets(
  mistake: ConfigMistake,
  commands: ReadonlyMap<string, CommandWithDefaults>
): ConfigMistake {
  const { place, message } = mistake
  const [setting, key, name] = place
  if (setting !== 'defaults' || name !== 'presets' || hasPresetsOption(commands.get(key))) {
    return mistake
  }
  const sections = [...commands].flatMap(([keyBelow, command]) => {
    return keyBelow.startsWith(`${key} `) && hasPresetsOption(command) ? [keyBelow] : []
  })
  return sections.length
    ? { place, message: `${message}. Set it in the section of: ${sections.join(', ')}` }
    : mistake
}

function hasPresetsOption(command: CommandWithDefaults | undefined): boolean {
  return !!command?.options.some(({ long }) => {
    return long === 'presets'
  })
}
