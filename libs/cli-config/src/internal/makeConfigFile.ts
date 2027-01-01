import { ConfigFile } from '@bemoje/config/ConfigFile'
import type { DefaultValues } from './DefaultValues'
import type { ICommand } from '@bemoje/cli/ICommand'
import { JsonFileStore } from '@bemoje/config/JsonFileStore'
import { JsonFileStoreWithSchema } from '@bemoje/config/JsonFileStoreWithSchema'
import type { KeptConfig } from './KeptConfig'
import type { Option } from '@bemoje/cli/Option'
import type { TObject } from '@sinclair/typebox'
import type { TProperties } from '@sinclair/typebox'
import { Type } from '@sinclair/typebox'
import { TypeBoxValidator } from '@bemoje/config/TypeBoxValidator'
import { defaultProblemsOf } from './defaultProblemsOf'
import { defaultsSchemaOf } from './defaultsSchemaOf'
import { presetSettings } from './presetSettings'
import { withContentChecked } from './withContentChecked'

type Commands = ReadonlyMap<string, readonly Option[]> | undefined

/** The config file of the CLI, of what its commands and the app say of it. `commands` is there for one with defaults. */
export function makeConfigFile(cli: ICommand, kept: KeptConfig, commands: Commands): ConfigFile<object> {
  const { filepath, store, upgrade, check } = kept.settings
  const keptStore = new JsonFileStoreWithSchema(
    new JsonFileStore<object>(filepath),
    schemaOf(kept, commands, { showsDefaults: true })
  )
  const problemsOf = (content: object) => {
    const { defaults } = content as { defaults?: DefaultValues }
    return [
      ...(commands && defaults ? defaultProblemsOf(commands, defaults) : []),
      ...(check?.(content, { cli }) ?? []),
    ]
  }
  return new ConfigFile<object>({
    store: store?.(keptStore) ?? keptStore,
    validator: withContentChecked<object>(new TypeBoxValidator(schemaOf(kept, commands)), problemsOf),
    history: kept.history,
    upgrade:
      upgrade &&
      ((content) => {
        return upgrade(content, { cli })
      }),
  })
}

// without `showsDefaults` no option has one, so none is ever written
function schemaOf(
  { settings, presetsCommand }: KeptConfig,
  commands: Commands,
  { showsDefaults }: { showsDefaults?: boolean } = {}
): TObject {
  const properties: TProperties = {
    ...settings.settings,
    ...(presetsCommand && presetSettings),
    ...(commands && { defaults: defaultsSchemaOf(commands, { showsDefaults }) }),
  }
  return Type.Object(properties, { default: {} })
}
