import { Command } from '@bemoje/cli/Command'
import type { Option } from '@bemoje/cli/Option'

/** A command with the options of `bfind search` that its prompt reads. */
export const searchCommand = new Command('search')
  .addArgument('[globs...]', { description: 'Globs of the path.' })
  .addOption('-p, --path [globs...]')
  .addOption('-P, --ignore-path [globs...]', {
    description: 'Globs of which none may match the path, plain or not.',
  })
  .addOption('-f, --file [regexes...]', { description: 'Regexes of the content.' })
  .addOption('-s, --case-sensitive')
  .addOption('-c, --cwd [dir]', { implicitValue: '.' })
  .addOption('-R, --relative')
  .addOption('-e, --ext [exts...]')
  .addOption('-E, --ignore-ext [exts...]')
  .addOption('-t, --type [types...]')
  .addOption('-T, --ignore-type [types...]')

/** Its options, without the built-in ones. */
export const searchOptions: Option[] = searchCommand.options.filter((option) => {
  return !option.builtin
})
