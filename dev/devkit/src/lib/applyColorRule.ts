import colors from 'ansi-colors'

/**
 * Turns the colors of everything devkit itself prints on or off, as the variables `NO_COLOR` and `FORCE_COLOR` ask, and
 * else by whether stdout is a terminal: a log is plain text. The tools it starts decide for themselves; they get no color
 * in a pipe either.
 *
 * @returns Whether colors are on.
 */
export function applyColorRule(env: NodeJS.ProcessEnv = process.env, isTerminal = process.stdout.isTTY === true) {
  return (colors.enabled = areColorsWanted(env, isTerminal))
}

function areColorsWanted(env: NodeJS.ProcessEnv, isTerminal: boolean): boolean {
  const { NO_COLOR, NODE_DISABLE_COLORS, FORCE_COLOR, TERM } = env
  if (NO_COLOR || NODE_DISABLE_COLORS) {
    return false
  }
  if (FORCE_COLOR) {
    return FORCE_COLOR !== '0' && FORCE_COLOR !== 'false'
  }
  return isTerminal && TERM !== 'dumb'
}
