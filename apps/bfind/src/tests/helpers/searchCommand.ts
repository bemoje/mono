import { Command } from '@bemoje/cli/Command'
import type { Option } from '@bemoje/cli/Option'

/** A command with the options of `bfind files` that its prompt reads. */
export const searchCommand = new Command('search')
  .addArgument('[globs...]', { description: 'Globs of the path.' })
  .addOption('-f, --filepath [globs...]')
  .addOption('-F, --ignore-filepath [globs...]', {
    description: 'Globs of which none may match the path, plain or not.',
  })
  .addOption('-b, --basename [globs...]')
  .addOption('-B, --ignore-basename [globs...]')
  .addOption('-t, --text [regexes...]', { description: 'Regexes of the content.' })
  .addOption('-c, --cwd [dir]', { implicitValue: '.' })
  .addOption('-R, --relative')
  .addOption('-e, --ext [kinds...]')
  .addOption('-E, --ignore-ext [kinds...]')
  .addOption('-a, --action [actions...]', { choices: ['print', 'copyPaths'] })

/** Its options, without the built-in ones. */
export const searchOptions: Option[] = searchCommand.options.filter((option) => {
  return !option.builtin
})
