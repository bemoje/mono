import { ConfigFile } from '@bemoje/config/ConfigFile'
import type { Static } from '@sinclair/typebox'
import { Type } from '@sinclair/typebox'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { once } from 'es-toolkit'
import { templates } from '../templates/templates'
import upath from 'upath'

export const ConfigSchema = Type.Object(
  {
    templates: Type.Object(
      {
        commands: Type.Object({
          openFileInIDE: templates.commands.openFileInIDE.createSchema(),
          addDependency: templates.commands.addDependency.createSchema(),
          addDevDependency: templates.commands.addDevDependency.createSchema(),
          removeDependency: templates.commands.removeDependency.createSchema(),
        }),
        files: Type.Object({
          packageJson: templates.files.packageJson.createSchema(),
          tsup: templates.files.tsup.createSchema(),
          readmeMd: templates.files.readmeMd.createSchema(),
          tsconfigJson: templates.files.tsconfigJson.createSchema(),
          indexTs: templates.files.indexTs.createSchema(),
        }),
      },
      { default: { commands: {}, files: {} } }
    ),
  },
  { default: { templates: { commands: {}, files: {} } } }
)

export type ConfigSchema = Static<typeof ConfigSchema>

/**
 * The config file of the repo that the current working directory is in: devkit.config.json in its root. It is looked
 * for when it is first asked for, not when devkit starts.
 */
export const getConfigFile = once(
  () => new ConfigFile(ConfigSchema, upath.join(getRepoRootDirpath(), 'devkit.config.json'))
)
