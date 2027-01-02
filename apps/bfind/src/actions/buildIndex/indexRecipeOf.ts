import { CommandLineError } from '@bemoje/cli/CommandLineError'
import type { ParsedOption } from '@bemoje/cli/ParsedOption'
import type { ICommand } from '@bemoje/cli/ICommand'
import { INDEX_VERSION } from '../../indexStore/INDEX_VERSION'
import type { IndexRecipe } from '../../indexStore/IndexRecipe'
import type { Option } from '@bemoje/cli/Option'
import type { RunContext } from '@bemoje/cli/RunContext'
import { alternativesOfGlob } from '../../util/alternativesOfGlob'
import { defaultOf } from '@bemoje/cli/defaultOf'
import { expandedByPresets } from '../../indexStore/expandedByPresets'
import { getCommandOptions } from '@bemoje/cli/getCommandOptions'
import { indexDefaultsOf } from '../../indexStore/indexDefaultsOf'
import { indexOptionsOf } from '../../indexStore/indexOptionsOf'
import { indexSettingsOf } from '../../indexStore/indexSettingsOf'
import { isAbsoluteGlob } from '../../util/isAbsoluteGlob'
import { parseOptions } from '@bemoje/cli/parseOptions'
import { relativeIncludeProblems } from '../../util/relativeIncludeProblems'
import { splitNegation } from '../../util/splitNegation'
import upath from 'upath'
import { toArgv } from '@bemoje/cli/toArgv'

// the environment variables of an earlier version, each with the variable that
// replaces it
const RENAMED_VARIABLES: Readonly<Record<string, string>> = {
  BFIND_INDEX_ROOTDIRS: 'BFIND_INDEX_INCLUDE',
  BFIND_INDEX_ROOTDIRS_INCLUDE_PATH: 'BFIND_INDEX_INCLUDE_PATH',
}

/**
 * Gives what the index is built with, for the command line of a build. A relative include on the command line is made
 * absolute, because a search that builds the index anew runs in another directory.
 *
 * @throws When a value source has an include that is not absolute or a regex that is not valid, and when an environment
 * variable of an earlier version is set.
 */
export function indexRecipeOf({ cmd, argv }: Pick<RunContext, 'cmd' | 'argv'>): IndexRecipe {
  assertNoVariableOfBefore()
  const options = indexOptionsOf(cmd)
  const { given, byDefault, isWithoutDefault } = optionsOfBuild(
    cmd,
    parseOptions(argv, getCommandOptions(cmd)).options
  )
  const ofIndex = ofOptions([...byDefault, ...given], options).map(withAbsoluteIncludes)
  assertSourceValuesOfBuild(cmd, options, ofIndex)
  assertAbsoluteByDefault(byDefault)
  // not what the default of --presets brings: a build anew reads that itself
  const kept = ofOptions(given, options).map(withAbsoluteIncludes)
  return {
    version: INDEX_VERSION,
    settings: indexSettingsOf(ofIndex, cmd),
    defaults: indexDefaultsOf(cmd),
    given: [
      ...(isWithoutDefault ? ['--without-default-presets'] : []),
      ...toArgv({ options: kept, args: [] }, { longNames: true }),
    ],
  }
}

type OptionsOfBuild = {
  given: readonly ParsedOption[]
  byDefault: readonly ParsedOption[]
  isWithoutDefault: boolean
}

// Those given, with what the presets hold that are named, and apart those of
// the default of --presets. It has none where presets are named, or were for
// the index that is built anew
function optionsOfBuild(cmd: ICommand, typed: readonly ParsedOption[]): OptionsOfBuild {
  const isTyped = (long: string) => {
    return typed.some(({ option }) => {
      return option.long === long
    })
  }
  if (isTyped('presets')) {
    return { given: expandedByPresets(cmd, typed), byDefault: [], isWithoutDefault: true }
  }
  const isWithoutDefault = isTyped('without-default-presets')
  return { given: typed, byDefault: isWithoutDefault ? [] : expandedByPresets(cmd, []), isWithoutDefault }
}

// by name: what a preset holds is read by copies of the options
function ofOptions(given: readonly ParsedOption[], options: readonly Option[]): ParsedOption[] {
  return given.filter(({ option }) => {
    return options.some(({ name }) => {
      return name === option.name
    })
  })
}

// the current directory is put before each alternative
function withAbsoluteIncludes(given: ParsedOption): ParsedOption {
  if (!isInclude(given)) {
    return given
  }
  const values = given.values.flatMap(alternativesOfGlob).map((include) => {
    return isAbsoluteGlob(include) ? include : upath.resolve(asGlob(process.cwd()), include)
  })
  return { ...given, values }
}

// without this error, the variable would do nothing, and the index would have
// other files
function assertNoVariableOfBefore(): void {
  const name = Object.keys(RENAMED_VARIABLES).find((variable) => {
    return process.env[variable] !== undefined
  })
  if (name !== undefined) {
    throw new CommandLineError([`The variable ${name} is not read: set ${RENAMED_VARIABLES[name]} in its place.`])
  }
}

function isInclude({ option }: ParsedOption): boolean {
  return option.name === 'include'
}

// Asked here and not of the options: a search reads what they have by default,
// and goes on with the index there is when a build would not
function assertSourceValuesOfBuild(
  cmd: ICommand,
  options: readonly Option[],
  given: readonly ParsedOption[]
): void {
  const errors = options.flatMap((option) => {
    const assertSourceValue = assertionOfBuild(option)
    // what is typed takes the place of the sources, which are not read then
    const isRead =
      option.addsToDefault ||
      !given.some((entry) => {
        return entry.option.name === option.name
      })
    return assertSourceValue && isRead ? (defaultOf({ ...option, assertSourceValue }, cmd).error ?? []) : []
  })
  if (errors.length) {
    throw new CommandLineError(errors)
  }
}

function assertionOfBuild({ name }: Option): Option['assertSourceValue'] {
  if (name === 'include') {
    return assertAbsoluteIncludes
  }
  return name.endsWith('Regex') ? assertIgnoreRegexes : undefined
}

// as one of the config, a relative one would be another directory for each
// search that builds the index
function assertAbsoluteIncludes(value: unknown): void {
  const problems = relativeIncludeProblems(value as string[])
  if (problems.length) {
    throw new Error(problems.join(' '))
  }
}

function assertIgnoreRegexes(value: unknown): void {
  for (const written of value as string[]) {
    new RegExp(splitNegation(written).pattern)
  }
}

// as one of the config too. Of presets that are named, it is as if typed
function assertAbsoluteByDefault(byDefault: readonly ParsedOption[]): void {
  const includes = byDefault.filter(isInclude).flatMap(({ values }) => {
    return values
  })
  const problems = relativeIncludeProblems(includes)
  if (problems.length) {
    throw new CommandLineError([`The default of --presets names a preset with --include: ${problems.join(' ')}`])
  }
}

// the directory as a glob that matches it alone, as its name may have the
// syntax of one
function asGlob(dirpath: string): string {
  return dirpath.replaceAll(/[?*()[\]|]/g, '[$&]')
}
