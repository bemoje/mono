import { CommandLineError } from '@bemoje/cli/CommandLineError'
import type { GivenOption } from '@bemoje/cli/GivenOption'
import type { ICommand } from '@bemoje/cli/ICommand'
import { INDEX_VERSION } from '../../indexStore/INDEX_VERSION'
import type { IndexRecipe } from '../../indexStore/IndexRecipe'
import type { IndexSettings } from '../../indexStore/IndexSettings'
import type { Option } from '@bemoje/cli/Option'
import type { RunContext } from '@bemoje/cli/RunContext'
import { defaultOf } from '@bemoje/cli/defaultOf'
import { expandedByPresets } from '../../indexStore/expandedByPresets'
import { getCommandOptions } from '@bemoje/cli/getCommandOptions'
import { indexDefaultsOf } from '../../indexStore/indexDefaultsOf'
import { indexOptionsOf } from '../../indexStore/indexOptionsOf'
import { isAbsoluteGlob } from '../../util/isAbsoluteGlob'
import { optionValuesOf } from '@bemoje/cli/optionValuesOf'
import { readOptions } from '@bemoje/cli/readOptions'
import { relativeRootdirProblems } from '../../util/relativeRootdirProblems'
import { splitNegation } from '../../util/splitNegation'
import upath from 'upath'
import { writeOptionWords } from '@bemoje/cli/writeOptionWords'

/**
 * What the command line of a build says the index is built with. A relative root directory is made absolute: the
 * search that builds the index anew runs in another directory. Throws for a relative one of a value source, and for
 * a regex of one that is none.
 */
export function indexRecipeOf({ cmd, argv }: Pick<RunContext, 'cmd' | 'argv'>): IndexRecipe {
  const options = indexOptionsOf(cmd)
  const ofIndex = (given: readonly GivenOption[]): GivenOption[] => {
    // by name: what a preset holds is read by copies of the options
    return given
      .filter(({ option }) => {
        return options.some(({ name }) => {
          return name === option.name
        })
      })
      .map(withAbsoluteRootdirs)
  }
  const typed = readOptions(argv, getCommandOptions(cmd)).given
  const given = ofIndex(expandedByPresets(cmd, typed))
  assertSourceValuesOfBuild(cmd, options, given)
  // the cast holds: the options are those the type is made of
  const settings = optionValuesOf(given, { defaultsOf: { cmd, options } }) as IndexSettings
  // not what the default of --presets brings: a build anew reads that itself
  const kept = typed.some(isNamingPresets) ? given : ofIndex(typed)
  return {
    version: INDEX_VERSION,
    settings,
    defaults: indexDefaultsOf(cmd),
    given: writeOptionWords(kept, { longNames: true }),
  }
}

function isNamingPresets({ option }: GivenOption): boolean {
  return option.long === 'presets'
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

// Asked here and not of the options: a search reads what they have by default,
// and goes on with the index there is when a build would not
function assertSourceValuesOfBuild(
  cmd: ICommand,
  options: readonly Option[],
  given: readonly GivenOption[]
): void {
  const errors = options.flatMap((option) => {
    const assertSourceValue = assertionOfBuild(option)
    // what is typed takes the place of the sources, which are not read then
    const isRead =
      option.addsToDefault ||
      !given.some((entry) => {
        return entry.option.name === option.name
      })
    return assertSourceValue && isRead ? (defaultOf({ ...option, assertSourceValue }, cmd).problem ?? []) : []
  })
  if (errors.length) {
    throw new CommandLineError(errors)
  }
}

function assertionOfBuild({ name }: Option): Option['assertSourceValue'] {
  if (name === 'rootdirs') {
    return assertAbsoluteRootdirs
  }
  return name.endsWith('Regex') ? assertIgnoreRegexes : undefined
}

// as one of the config, a relative one would be another directory for each
// search that builds the index
function assertAbsoluteRootdirs(value: unknown): void {
  const problems = relativeRootdirProblems(value as string[])
  if (problems.length) {
    throw new Error(problems.join(' '))
  }
}

function assertIgnoreRegexes(value: unknown): void {
  for (const written of value as string[]) {
    new RegExp(splitNegation(written).pattern)
  }
}

// the directory as a glob that matches it alone, as its name may have the
// syntax of one
function asGlob(dirpath: string): string {
  return dirpath.replaceAll(/[?*()[\]]/g, '[$&]')
}
