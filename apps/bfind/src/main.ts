import { CONFIG_FILEPATH } from './constants'
import { Command } from 'commander'
import { INDEX_CONFIG_KEYS } from './config'
import { buildIndex } from './actions/buildIndex/buildIndex'
import { configFile } from './config'
import { defaultOpenInEditorCommand } from '@bemoje/os/defaultOpenInEditorCommand'
import { isEqual } from 'es-toolkit'
import { pick } from 'es-toolkit'
import pkg from '../package.json' with { type: 'json' }
import { runProgram } from '@bemoje/run/runProgram'
import { search } from './actions/search/search'
import { wipeIndex } from './util/wipeIndex'

const cli = new Command('bfind')
  .version(pkg.version)
  .description(
    [
      'Fast (instantaneous) file search anywhere in your system.',
      'Directories are highlighted in cyan color in the search results.',
      'The search results are sorted by their last modified date.',
      'Regex ignore patterns are configurable in the JSON config file (bfind config).',
      'Contents of files are not indexed/searchable - only the paths to the files.',
    ].join(' ')
  )

cli
  .command('search')
  .alias('s')
  .description('Search the filesystem.')
  .argument(
    '<searchTerms...>',
    'Each argument is a search term where all terms must match somewhere in a path to be included in the result.'
  )
  .option('-f, --fileSearchTerms <terms...>', 'Search inside every file in the search result.')
  .option('-d, --dir <dir>', 'Limit search to a given directory. Overrides the --cwd option.')
  .option('-c, --cwd', 'Search only the current working directory.')
  .option('-p, --pipe', 'Output only filepaths, no colors or other information.')
  .option('-e, --extensions <exts...>', 'Include only files with provided file-extensions.')
  .addHelpText(
    'after',
    [
      '',
      'Examples:',
      "  bfind search index.ts        Return a list of paths to all 'index.ts' files.",
      "  bfind search src index.ts    Search for all paths that have 'src' and 'index.ts' somewhere in them.",
    ].join('\n')
  )
  .action(search)

cli
  .command('index')
  .alias('i')
  .description('Update the search index of the filesystem: scan and index all configured directories and files.')
  .action(buildIndex)

cli
  .command('config')
  .description('Edit the config file in a text editor. A change to what is indexed deletes the index.')
  .option('--path', 'print the path to the config file and exit')
  .action(async (options: { path?: boolean }) => {
    const before = configFile.load()
    if (options.path) {
      console.log(CONFIG_FILEPATH)
      return
    }
    const [program, ...args] = defaultOpenInEditorCommand().split(' ')
    // The path is an argument of its own: no shell reads it, whatever it holds
    await runProgram(program, [...args, CONFIG_FILEPATH], { stdio: 'inherit' })
    if (!isEqual(pick(before, INDEX_CONFIG_KEYS), pick(configFile.load(), INDEX_CONFIG_KEYS))) {
      wipeIndex()
      console.log('The index was deleted, as what it holds changed. Run `bfind index` to build it.')
    }
  })

void cli.parseAsync()
