---
'@bemoje/config': major
---

`ConfigFile` is handed its parts: `new ConfigFile({ data, validation, history? })`, of the interfaces `Data`, `Validation`, `History` and `HistoryEntry`. For a JSON file with a TypeBox schema, write `createConfigFile(schema, filepath, options)` where `new ConfigFile(schema, filepath, options)` was.

- `ConfigFile<T>` is generic over the content, has no `schema` and no `filepath`, and `new` makes one instance a call, not one a path. `data`, `validation` and `history` are public, and `save` is private.
- `restore` takes the text of a config, not a path.
- `JsonFileStrategy` is `ConfigFileData`, whose schema is handled by `ConfigFileDataWithSchema` around it; `SchemaConfigStrategy` is `ConfigFileSchema`. `ConfigDataStrategy` and `ConfigValidationStrategy` are `Data` and `Validation`.
- `new ConfigHistory(dirpath, { max, extension })`: `add(text, date)` and `entries()` replace `add(filepath)` and `filepaths()`. Only files named as it names them, with its extension, are copies: any other in the directory is no longer listed or removed.
- A file that is no JSON is an error with the line and column.

`load` writes only when filling in the defaults changed the content: a file that only lacks `$schema` is left as it is, until the config is changed.

Fixed: `reset` and `restore` write over an edit made to the file since the instance loaded it, which could stay before.
