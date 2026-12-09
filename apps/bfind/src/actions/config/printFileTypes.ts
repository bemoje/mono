import colors from 'ansi-colors'
import { configFile } from '../../config'
import { getFileTypes } from '../../util/getFileTypes'

/** Prints the file types, as `-t` and `ignoreTypes` know them: those of the config marked. */
export function printFileTypes(): void {
  const config = configFile.load()
  const lines = Object.entries(getFileTypes(config)).map(([name, globs]) => {
    return `${colors.cyan(name)}: ${globs.join(', ')}${name in config.types ? colors.dim('  (config)') : ''}`
  })
  console.log(lines.join('\n'))
}
