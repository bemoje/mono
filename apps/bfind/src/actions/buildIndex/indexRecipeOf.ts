import type { Config } from '../../config'
import type { GivenOption } from '@bemoje/cli/GivenOption'
import type { IndexRecipe } from '../../indexStore/IndexRecipe'
import type { IndexSettings } from '../../indexStore/IndexSettings'
import type { RunContext } from '@bemoje/cli/RunContext'
import { getCommandOptions } from '@bemoje/cli/getCommandOptions'
import { indexDefaultsOf } from '../../indexStore/indexDefaultsOf'
import { indexOptionsOf } from '../../indexStore/indexOptionsOf'
import { isAbsoluteGlob } from '../../util/isAbsoluteGlob'
import { optionValuesOf } from '@bemoje/cli/optionValuesOf'
import { readOptions } from '@bemoje/cli/readOptions'
import upath from 'upath'
import { writeOptionWords } from '@bemoje/cli/writeOptionWords'

/**
 * What the command line of a build says the index is built with. A relative root directory is made absolute: the
 * search that builds the index anew runs in another directory.
 */
export function indexRecipeOf(
  { cmd, argv }: Pick<RunContext, 'cmd' | 'argv'>,
  config: Pick<Config, 'caseInsensitive'>
): IndexRecipe {
  const options = indexOptionsOf(cmd)
  const given = readOptions(argv, getCommandOptions(cmd))
    .given.filter(({ option }) => {
      return options.includes(option)
    })
    .map(withAbsoluteRootdirs)
  const { caseInsensitive } = config
  // the cast holds: the options are those the type is made of
  const settings = { ...optionValuesOf(given, { defaultsOf: options }), caseInsensitive } as IndexSettings
  return {
    settings,
    defaults: indexDefaultsOf(options, config),
    given: writeOptionWords(given, { longNames: true }),
  }
}

function withAbsoluteRootdirs(given: GivenOption): GivenOption {
  if (given.option.name !== 'rootdirs') {
    return given
  }
  const values = given.values.map((dirpath) => {
    return isAbsoluteGlob(dirpath) ? dirpath : upath.resolve(asGlob(process.cwd()), dirpath)
  })
  return { ...given, values }
}

// the directory as a glob that matches it alone, as its name may have the
// syntax of one
function asGlob(dirpath: string): string {
  return dirpath.replaceAll(/[?*()[\]]/g, '[$&]')
}
