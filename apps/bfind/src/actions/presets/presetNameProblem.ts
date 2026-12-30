import { PRESET_NAME_PATTERN } from '../../config'

/** Why the config would refuse the name of a preset. Nothing when it would not. */
export function presetNameProblem(name: string): string | undefined {
  return new RegExp(PRESET_NAME_PATTERN).test(name)
    ? undefined
    : 'The name of a preset has no whitespace, and does not start with + or -.'
}
