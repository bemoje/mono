import type { CliWithConfig } from '../../types/CliWithConfig'
import type { CommandWithDefaults } from '../defaults/CommandWithDefaults'
import { ConfigFile } from '@bemoje/config/ConfigFile'
import type { ConfigHistory } from '@bemoje/config/ConfigHistory'
import type { ConfigMistake } from '../../types/ConfigMistake'
import type { ConfigSettings } from '../../types/ConfigSettings'
import type { ConfigState } from './ConfigState'
import type { ConfigStore } from '@bemoje/config/ConfigStore'
import { JsonFileStore } from '@bemoje/config/JsonFileStore'
import { JsonFileStoreWithSchema } from '@bemoje/config/JsonFileStoreWithSchema'
import type { TObject } from '@sinclair/typebox'
import { Type } from '@sinclair/typebox'
import { TypeBoxValidator } from '@bemoje/config/TypeBoxValidator'
import { defaultMistakesOf } from '../defaults/defaultMistakesOf'
import { defaultsSchemaOf } from '../defaults/defaultsSchemaOf'
import { presetsSchemaOf } from '../presets/presetsSchemaOf'
import { soundContentOf } from '../mistakes/soundContentOf'
import { withContentChecked } from './withContentChecked'
import { withSectionsOfPresets } from '../presets/withSectionsOfPresets'

// what differs between the file that is written, the file that is only read,
// and the file for a change of the presets
type Kind = {
  /**
   * Gives the store that reads and writes the config. `json` handles only the file, and `withSchema` also writes the
   * schema beside it. When this is left out, `withSchema` is used.
   */
  storedBy?: (json: ConfigStore<object>, withSchema: ConfigStore<object>) => ConfigStore<object>
  history?: ConfigHistory
  upgrade?: ConfigSettings['upgrade']
  /** Whether loading the config throws for the `mistake`. When this is left out, it throws for every mistake. */
  isFatal?: (mistake: ConfigMistake) => boolean
  /** Adds to the `content` what the defaults of a schema cannot say. */
  withMore?: (content: object) => object
}

/**
 * Creates the object that loads, checks and saves the config file of an app. `commands` are the commands whose defaults
 * the config can set. They are undefined for an app without defaults in its config.
 */
export function configFileOf(
  cli: CliWithConfig,
  state: ConfigState,
  commands: ReadonlyMap<string, CommandWithDefaults> | undefined,
  {
    storedBy = (_json, withSchema) => {
      return withSchema
    },
    history,
    upgrade = state.settings.upgrade,
    isFatal = () => {
      return true
    },
    withMore,
  }: Kind
): ConfigFile<object> {
  const { filepath, store } = state.settings
  const jsonStore = new JsonFileStore<object>(filepath)
  const schema = schemaOf(state, commands, { showsDefaults: true })
  const baseStore = storedBy(jsonStore, new JsonFileStoreWithSchema(jsonStore, schema))
  return new ConfigFile<object>({
    store: store?.(baseStore) ?? baseStore,
    validator: withContentChecked<object>(new TypeBoxValidator(schemaOf(state, commands)), {
      explained: (mistake) => {
        return state.settings.presets && commands ? withSectionsOfPresets(mistake, commands) : mistake
      },
      furtherMistakesOf: furtherMistakesOf(cli, state.settings, commands),
      isFatal,
      withMore,
    }),
    history,
    upgrade:
      upgrade &&
      ((content) => {
        return upgrade(content, { cli })
      }),
  })
}

// without `says`, the schema has no default of an option, so that loading a
// config never writes one into it
function schemaOf(
  { commandsAcceptingPresets }: ConfigState,
  commands: ReadonlyMap<string, CommandWithDefaults> | undefined,
  says?: { showsDefaults?: boolean }
): TObject {
  const properties = {
    ...(commandsAcceptingPresets && { presets: presetsSchemaOf(commandsAcceptingPresets) }),
    ...(commands && { defaults: defaultsSchemaOf(commands, says) }),
  }
  return Type.Object(properties, { default: {} })
}

// this finds the mistakes that the schema does not. The defaults are parsed
// first, and the check of the app runs after that. Each gets only the sections
// without a mistake
function furtherMistakesOf(
  cli: CliWithConfig,
  settings: ConfigSettings,
  commands: ReadonlyMap<string, CommandWithDefaults> | undefined
) {
  return (content: object, mistakes: readonly ConfigMistake[]): ConfigMistake[] => {
    const ofValues = commands
      ? defaultMistakesOf(commands, soundContentOf(content, mistakes, commands).defaults ?? {})
      : []
    const sound = soundContentOf(content, [...mistakes, ...ofValues], commands)
    return [...ofValues, ...(settings.check?.(sound, { cli }) ?? [])]
  }
}
