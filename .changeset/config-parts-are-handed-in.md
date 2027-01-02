---
'@bemoje/config': major
---

`ConfigFile` is handed its parts: `new ConfigFile({ store, validator, history?, upgrade? })`, of the interfaces `ConfigStore`, `ConfigValidator`, `ConfigHistory` and `ConfigHistoryEntry`. For a JSON file with a TypeBox schema, write `createConfigFile(schema, filepath, options)` where `new ConfigFile(schema, filepath, options)` was.

- `ConfigFile<T>` is generic over the content, has no `schema` and no `filepath`, and `new` makes one instance a call, not one a path. `store`, `validator` and `history` are public, and `save` is private.
- `restore` takes the text of a config, not a path.
- `JsonFileStrategy` is `JsonFileStore`, whose schema is handled by `JsonFileStoreWithSchema` around it; `SchemaConfigStrategy` is `TypeBoxValidator`. `ConfigDataStrategy` and `ConfigValidationStrategy` are `ConfigStore` and `ConfigValidator`.
- `ConfigHistory` is `DirectoryHistory`: `new DirectoryHistory(dirpath, { max, extension })`, whose `add(text, date)` and `entries()` replace `add(filepath)` and `filepaths()`. Only files named as it names them, with its extension, are copies: any other in the directory is no longer listed or removed.
- A file that is no JSON is an error with the line and column.

`load` writes only when filling in the defaults or `upgrade`, which makes a config of an earlier shape into that of now, changed the content: a file that only lacks `$schema` is left as it is, until the config is changed. A text that `load` writes over is kept in the history. `loadOrDefaults` is new: as `load`, but when there is no config it gives the defaults and writes nothing. `JsonFileStoreWithSchema` saves the schema only beside a file that is there, or is written.

Fixed:

- `reset` and `restore` write over an edit made to the file since the instance loaded it, which could stay before.
- `TypeBoxValidator.applyDefaults` fills in only what is not there. A value of the wrong kind, as `[]` where an object is expected, is refused as written, and no longer turned into another, which passed and was saved. It no longer changes the content it is handed.

The error of a text that is not JSON is worded anew.
