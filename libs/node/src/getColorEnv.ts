import colors from 'ansi-colors'

/**
 * What to add to the environment of a child whose output this process captures and then prints, so that it colors
 * exactly while `ansi-colors` is on here: `FORCE_COLOR=1`, as the child sees no terminal, or `NO_COLOR=1`, as some tools
 * color in a pipe too. The other of the two is `undefined`, to remove it.
 */
export function getColorEnv(): Record<'FORCE_COLOR' | 'NO_COLOR', string | undefined> {
  return colors.enabled ? { FORCE_COLOR: '1', NO_COLOR: undefined } : { FORCE_COLOR: undefined, NO_COLOR: '1' }
}
