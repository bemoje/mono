# @bemoje/config

Configuration file management with JSON persistence and TypeBox schema validation.

[![TypeScript](https://img.shields.io/badge/TypeScript-6-blue)](https://www.typescriptlang.org/) [![Module](https://img.shields.io/badge/Module-ESM-yellow)](https://nodejs.org/api/esm.html)

## Exports

<!-- EXPORTS_START generated, overwritten -->

- [**ConfigFile**](./src/ConfigFile.ts): A config: read, checked, filled in with its defaults and written by the parts it is handed. With a history, every config it loads or writes is added to it, and so is one that is replaced whole, as it is.
- [**ConfigFileData**](./src/ConfigFileData.ts): A config kept as JSON in a file. A write changes the file only when the content differs from what was last read or written, however the file is formatted: a change that another made to the file since is seen by the next read.
- [**ConfigFileDataWithSchema**](./src/ConfigFileDataWithSchema.ts): A config file with its JSON Schema saved beside it, which the file names by its `'$schema'` property: an editor that reads it, as VS Code, describes, completes and checks the file as it is written. What is parsed is without that property.
- [**ConfigFileSchema**](./src/ConfigFileSchema.ts): A config checked against a TypeBox schema, and filled in with the defaults of the schema.
- [**ConfigHistory**](./src/ConfigHistory.ts): Earlier configs as files in a directory, each named by the local time it was taken, as `'2026-12-09_19-30-02.json'`. Only the newest are kept. Other files in the directory are left alone.
- [**createConfigFile**](./src/createConfigFile.ts): A config file of JSON checked by a TypeBox schema, which is saved beside it. With `history`, its earlier configs are kept in that directory: only the newest, as many as the limit says.

Types:

- [**Data**](./src/types/Data.ts): Where a config is kept, and how its text is read.
- [**History**](./src/types/History.ts): Earlier configs, as their texts.
- [**HistoryEntry**](./src/types/HistoryEntry.ts): One earlier config of a history.
- [**Validation**](./src/types/Validation.ts): How a config is checked, and filled in with its defaults.

<!-- EXPORTS_END -->

## Installation

```bash
npm install @bemoje/config
```

## Features

- Schema-validated configuration with TypeBox
- Automatic default value merging
- JSON file persistence, with the schema saved beside the file for the editor
- A history of earlier configs
- Each part can be replaced by one of your own

## Usage

### A config file

```ts
import { createConfigFile } from '@bemoje/config'
import { Type } from '@sinclair/typebox'

const schema = Type.Object({
  port: Type.Number({ default: 3000 }),
  host: Type.String({ default: 'localhost' }),
})

const config = createConfigFile(schema, './config.json', { history: { dirpath: './config-history' } })

// Load config (creates the file with the defaults if it doesn't exist)
config.load() // => { port: 3000, host: 'localhost' }

config.update((current) => ({ ...current, port: 8080 }))
config.reset() // the defaults
config.restore('{ "port": 9000 }') // the config of a text, such as that of an earlier one
```

`reset` and `restore` keep the config they replace in the history, also one that is not valid.

### The parts

`ConfigFile` is handed three parts and knows only their interfaces: what passes between them is the text of the config, as it is kept.

| Interface    | Does                                                 | Here                                        |
| ------------ | ---------------------------------------------------- | ------------------------------------------- |
| `Data`       | keeps the config: `read`, `parse` and `write`        | `ConfigFileData`: JSON in a file            |
| `Validation` | checks it and fills in its defaults: `applyDefaults` | `ConfigFileSchema`: a TypeBox schema        |
| `History`    | keeps earlier ones, if wanted: `add` and `entries`   | `ConfigHistory`: a file each in a directory |

`ConfigFileDataWithSchema` is a `Data` around a `ConfigFileData`, which saves a JSON Schema beside the file and names it by `$schema`. `createConfigFile` wires them:

```ts
import { ConfigFile, ConfigFileData, ConfigFileDataWithSchema, ConfigFileSchema } from '@bemoje/config'

const configFile = new ConfigFile({
  data: new ConfigFileDataWithSchema(new ConfigFileData('./config.json'), schema),
  validation: new ConfigFileSchema(schema),
})
```

### A part of your own

A `Data` around another, which leaves out a setting that there is no longer:

```ts
import type { Data } from '@bemoje/config'

const withoutTheme = <T>(data: Data<T>): Data<T> => ({
  read: () => data.read(),
  parse: (text) => {
    const { theme: _, ...rest } = data.parse(text) as Record<string, unknown>
    return rest
  },
  write: (content) => data.write(content),
})
```
