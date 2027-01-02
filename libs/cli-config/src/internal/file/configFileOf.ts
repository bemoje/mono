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
import { soundPartOf } from '../mistakes/soundPartOf'
import { withContentChecked } from './withContentChecked'
import { withHolderOfPresets } from '../presets/withHolderOfPresets'

// what one kind of the config file does its own way
type Kind = {
  /** how it is read and written, of its JSON and of that with the schema beside it */
  keptBy?: (json: ConfigStore<object>, withSchema: ConfigStore<object>) => ConfigStore<object>
  history?: ConfigHistory
  upgrade?: ConfigSettings['upgrade']
  /** which mistakes it refuses, every one when left out */
  isRefused?: (mistake: ConfigMistake) => boolean
  /** fills in what the defaults of a schema cannot say */
  withMore?: (content: object) => object
}

/** The config file of the CLI, of what its commands and the app say of it. */
export function configFileOf(
  cli: CliWithConfig,
  state: ConfigState,
  commands: ReadonlyMap<string, CommandWithDefaults> | undefined,
  {
    keptBy = (_json, withSchema) => {
      return withSchema
    },
    history,
    upgrade = state.settings.upgrade,
    isRefused = () => {
      return true
    },
    withMore,
  }: Kind
): ConfigFile<object> {
  const { filepath, store } = state.settings
  const jsonStore = new JsonFileStore<object>(filepath)
  const schema = schemaOf(state, commands, { showsDefaults: true })
  const keptStore = keptBy(jsonStore, new JsonFileStoreWithSchema(jsonStore, schema))
  return new ConfigFile<object>({
    store: store?.(keptStore) ?? keptStore,
    validator: withContentChecked<object>(new TypeBoxValidator(schemaOf(state, commands)), {
      explained: (mistake) => {
        return state.settings.presets && commands ? withHolderOfPresets(mistake, commands) : mistake
      },
      furtherMistakesOf: furtherMistakesOf(cli, state.settings, commands),
      isRefused,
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

// without either, no option has a default, so none is ever written
function schemaOf(
  { presetTakers }: ConfigState,
  commands: ReadonlyMap<string, CommandWithDefaults> | undefined,
  says?: { showsDefaults?: boolean }
): TObject {
  const properties = {
    ...(presetTakers && { presets: presetsSchemaOf(presetTakers) }),
    ...(commands && { defaults: defaultsSchemaOf(commands, says) }),
  }
  return Type.Object(properties, { default: {} })
}

// of the values as if typed, then of the app, each of what has no mistake yet
function furtherMistakesOf(
  cli: CliWithConfig,
  settings: ConfigSettings,
  commands: ReadonlyMap<string, CommandWithDefaults> | undefined
) {
  return (content: object, mistakes: readonly ConfigMistake[]): ConfigMistake[] => {
    const ofValues = commands
      ? defaultMistakesOf(commands, soundPartOf(content, mistakes, commands).defaults ?? {})
      : []
    const sound = soundPartOf(content, [...mistakes, ...ofValues], commands)
    return [...ofValues, ...(settings.check?.(sound, { cli }) ?? [])]
  }
}
