import { Command } from '@bemoje/cli/Command'
import type { Option } from '@bemoje/cli/Option'

/** A command with the options of `bfind files` that its prompt reads. */
export const searchCommand = new Command('search')
  .addArgument('[globs...]', { description: 'Globs of the path.' })
  .addOption('-f, --filepath [globs...]', { description: 'Globs that each must match the path, and none with !.' })
  .addOption('-b, --basename [globs...]')
  .addOption('-t, --text [regexes...]', { description: 'Regexes of the content.' })
  .addOption('-c, --cwd [dir]', { implicitValue: '.' })
  .addOption('-A, --absolute', { negate: true })
  .addOption('-n, --line-numbers', { negate: true })
  .addOption('-i, --interactive', { negate: true })
  .addOption('-e, --ext [kinds...]')
  .addOption('-a, --action [actions...]', { choices: ['print', 'copyPaths'] })

/** Its options, without the built-in ones. */
export const searchOptions: Option[] = searchCommand.options.filter((option) => {
  return !option.builtin
})
