import { ConfigFile } from './ConfigFile'
import { JsonFileStore } from './JsonFileStore'
import { JsonFileStoreWithSchema } from './JsonFileStoreWithSchema'
import { TypeBoxValidator } from './TypeBoxValidator'
import { DirectoryHistory } from './DirectoryHistory'
import type { Static } from '@sinclair/typebox'
import type { TSchema } from '@sinclair/typebox'
import upath from 'upath'

/**
 * A config file of JSON checked by a TypeBox schema, which is saved beside it. With `history`, its earlier configs are
 * kept in that directory: only the newest, as many as the limit says.
 */
export function createConfigFile<Schema extends TSchema>(
  schema: Schema,
  filepath: string,
  { history }: { history?: { dirpath: string; max?: number } } = {}
): ConfigFile<Static<Schema>> {
  const file = new JsonFileStore<Static<Schema>>(filepath)
  const extension = upath.extname(filepath)
  return new ConfigFile({
    store: new JsonFileStoreWithSchema(file, schema),
    validator: new TypeBoxValidator(schema),
    history: history && new DirectoryHistory(history.dirpath, { max: history.max, extension }),
  })
}
