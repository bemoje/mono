import { Command } from '@bemoje/cli/Command'
import type { Option } from '@bemoje/cli/Option'

/** A command with the options of `bfind search` that its prompt reads. */
export const searchCommand = new Command('search')
  .addArgument('[terms...]', { description: 'Terms of the path.' })
  .addOption('-p, --path [terms...]')
  .addOption('-g, --glob [pattern]', { description: 'A glob the path must match, at any depth unless absolute.' })
  .addOption('-f, --file [terms...]', { description: 'Terms of the content.' })
  .addOption('-x, --regex [patterns...]')
  .addOption('-c, --cwd [dir]', { implicitValue: '.' })
  .addOption('-R, --relative')
  .addOption('-e, --ext [exts...]')
  .addOption('-t, --type [types...]')

/** Its options, without the built-in ones. */
export const searchOptions: Option[] = searchCommand.options.filter((option) => {
  return !option.builtin
})
