import type { CliWithConfig } from '../../types/CliWithConfig'
import { ConfigFile } from '@bemoje/config/ConfigFile'
import type { ConfigStore } from '@bemoje/config/ConfigStore'
import type { ConfigMistake } from '../../types/ConfigMistake'
import { JsonFileStore } from '@bemoje/config/JsonFileStore'
import { JsonFileStoreWithSchema } from '@bemoje/config/JsonFileStoreWithSchema'
import type { ConfigState } from './ConfigState'
import type { TObject } from '@sinclair/typebox'
import { Type } from '@sinclair/typebox'
import { TypeBoxValidator } from '@bemoje/config/TypeBoxValidator'
import { defaultMistakesOf } from '../defaults/defaultMistakesOf'
import { defaultsSchemaOf } from '../defaults/defaultsSchemaOf'
import { isOfSettingOrNoCommand } from '../mistakes/isOfSettingOrNoCommand'
import { soundPartOf } from '../mistakes/soundPartOf'
import util from 'node:util'
import { withContentChecked } from './withContentChecked'
import { withListsWritten } from '../defaults/withListsWritten'

/**
 * The config file of the CLI, of what its commands, its plugins and the app say of it. It refuses a content with a
 * mistake. One to change a `setting` refuses only those of the setting or of no command, but any mistake of a config of
 * an earlier shape, which would lose what has no sound place in that of now. One that `isReadOnly` writes nothing,
 * neither the file, its schema nor a copy.
 */
export function makeConfigFile(
  cli: CliWithConfig,
  state: ConfigState,
  { setting, isReadOnly }: { setting?: string; isReadOnly?: boolean } = {}
): ConfigFile<object> {
  const { filepath, store, upgrade } = state.settings
  const jsonStore = new JsonFileStore<object>(filepath)
  const schemaStore = new JsonFileStoreWithSchema(jsonStore, schemaOf(state, { showsDefaults: true }))
  const keptStore = isReadOnly ? readOnlyStoreOf(jsonStore, schemaStore) : schemaStore
  let isMoved = false
  const isRefused = (mistake: ConfigMistake): boolean => {
    return setting === undefined || isMoved || isOfSettingOrNoCommand(mistake, setting, state)
  }
  // what is only read holds no list that the file does not
  const withLists = (content: object): object => {
    return state.commands && !isReadOnly ? withListsWritten(content, state.commands) : content
  }
  return new ConfigFile<object>({
    store: store?.(keptStore) ?? keptStore,
    validator: withContentChecked<object>(new TypeBoxValidator(schemaOf(state)), {
      furtherMistakesOf: furtherMistakesOf(cli, state),
      isRefused,
      withMore: withLists,
    }),
    history: isReadOnly ? undefined : state.history,
    upgrade:
      upgrade &&
      ((content) => {
        // also an upgrade that changes what it is handed
        const before = structuredClone(content)
        const upgraded = upgrade(content, { cli })
        isMoved = !util.isDeepStrictEqual(before, upgraded)
        return upgraded
      }),
  })
}

// the schema store parses, and only it writes the schema when it reads
function readOnlyStoreOf(jsonStore: ConfigStore<object>, schemaStore: ConfigStore<object>): ConfigStore<object> {
  return {
    read: () => {
      return jsonStore.read()
    },
    parse: (text) => {
      return schemaStore.parse(text)
    },
    // the text of what is written, which nothing keeps
    write: () => {
      return ''
    },
  }
}

// of the values as if typed, then of the app, each of what has no mistake yet
function furtherMistakesOf(cli: CliWithConfig, { settings, commands }: ConfigState) {
  return (content: object, mistakes: readonly ConfigMistake[]): ConfigMistake[] => {
    const ofValues = commands
      ? defaultMistakesOf(commands, soundPartOf(content, mistakes, commands).defaults ?? {})
      : []
    const sound = soundPartOf(content, [...mistakes, ...ofValues], commands)
    return [...ofValues, ...(settings.check?.(sound, { cli }) ?? [])]
  }
}

// without either, no option has a default, so none is ever written
function schemaOf({ added, commands }: ConfigState, says?: { showsDefaults?: boolean }): TObject {
  const ofPlugins = [...added].map(([name, { schema }]) => {
    return [name, schema]
  })
  const properties = {
    ...Object.fromEntries(ofPlugins),
    ...(commands && { defaults: defaultsSchemaOf(commands, says) }),
  }
  return Type.Object(properties, { default: {} })
}
