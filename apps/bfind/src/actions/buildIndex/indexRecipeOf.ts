import { CommandLineError } from '@bemoje/cli/CommandLineError'
import type { GivenOption } from '@bemoje/cli/GivenOption'
import type { ICommand } from '@bemoje/cli/ICommand'
import type { IndexRecipe } from '../../indexStore/IndexRecipe'
import type { IndexSettings } from '../../indexStore/IndexSettings'
import type { Option } from '@bemoje/cli/Option'
import type { RunContext } from '@bemoje/cli/RunContext'
import { defaultOf } from '@bemoje/cli/defaultOf'
import { getCommandOptions } from '@bemoje/cli/getCommandOptions'
import { indexDefaultsOf } from '../../indexStore/indexDefaultsOf'
import { indexOptionsOf } from '../../indexStore/indexOptionsOf'
import { isAbsoluteGlob } from '../../util/isAbsoluteGlob'
import { optionValuesOf } from '@bemoje/cli/optionValuesOf'
import { readOptions } from '@bemoje/cli/readOptions'
import { relativeRootdirProblems } from '../../util/relativeRootdirProblems'
import upath from 'upath'
import { writeOptionWords } from '@bemoje/cli/writeOptionWords'

// that of --rootdirs, by the prefix that bfind gives the environment
const ROOTDIRS_VARIABLE = 'BFIND_INDEX_ROOTDIRS'

/**
 * What the command line of a build says the index is built with. A relative root directory is made absolute: the
 * search that builds the index anew runs in another directory. Throws for a relative one of the environment.
 */
export function indexRecipeOf({ cmd, argv }: Pick<RunContext, 'cmd' | 'argv'>): IndexRecipe {
  const options = indexOptionsOf(cmd)
  const given = readOptions(argv, getCommandOptions(cmd))
    .given.filter(({ option }) => {
      return options.includes(option)
    })
    .map(withAbsoluteRootdirs)
  // one that is typed takes the place of the variable, which is not read then
  if (!given.some(isRootdirs)) {
    assertAbsoluteRootdirsOfEnvironment(cmd, options)
  }
  // the cast holds: the options are those the type is made of
  const settings = optionValuesOf(given, { defaultsOf: { cmd, options } }) as IndexSettings
  return {
    settings,
    defaults: indexDefaultsOf(cmd),
    given: writeOptionWords(given, { longNames: true }),
  }
}

function withAbsoluteRootdirs(given: GivenOption): GivenOption {
  if (!isRootdirs(given)) {
    return given
  }
  const values = given.values.map((dirpath) => {
    return isAbsoluteGlob(dirpath) ? dirpath : upath.resolve(asGlob(process.cwd()), dirpath)
  })
  return { ...given, values }
}

function isRootdirs({ option }: GivenOption): boolean {
  return option.name === 'rootdirs'
}

// as one of the config, a relative one would be another directory for each
// search that builds the index
function assertAbsoluteRootdirsOfEnvironment(cmd: ICommand, options: readonly Option[]): void {
  // there is one: an index is of the root directories
  const rootdirs = options.find(({ name }) => {
    return name === 'rootdirs'
  })!
  const { value, sources } = defaultOf(rootdirs, cmd)
  const isOfEnvironment = sources.some(({ name }) => {
    return name === 'environment'
  })
  const problems = isOfEnvironment ? relativeRootdirProblems(value as string[]) : []
  if (problems.length) {
    throw new CommandLineError(
      problems.map((problem) => {
        return `${ROOTDIRS_VARIABLE}: ${problem}`
      })
    )
  }
}

// the directory as a glob that matches it alone, as its name may have the
// syntax of one
function asGlob(dirpath: string): string {
  return dirpath.replaceAll(/[?*()[\]]/g, '[$&]')
}
