import { homedir } from 'node:os'

/**
 * Expands environment variables in a filepath string.
 * Supports both `$VAR` and `${VAR}` syntax.
 * Unresolved variables are replaced with an empty string, but for the one in which Windows keeps the home directory, which
 * is that directory where it is not set: the default output path of earlier versions, which a saved config holds, starts
 * with it.
 */
export function expandEnvVars(filepath: string): string {
  return filepath.replaceAll(/\${(\w+)}|\$(\w+)/g, (_, a, b) => {
    const name = a || b
    return process.env[name] ?? (name === 'USERPROFILE' ? homedir() : '')
  })
}
