# @bemoje/config

Configuration file management with JSON persistence and TypeBox schema validation.

[![TypeScript](https://img.shields.io/badge/TypeScript-6-blue)](https://www.typescriptlang.org/) [![Module](https://img.shields.io/badge/Module-ESM-yellow)](https://nodejs.org/api/esm.html)

## Exports

<!-- EXPORTS_START generated, overwritten -->

- [**ConfigFile**](./src/ConfigFile.ts): Configuration file manager that provides schema validation and file I/O using the Strategy pattern. Ensures that only one instance exists per file path, and allows for loading and updating configuration data with validation and default values applied. With the history option, every config it loads or saves is kept as a copy in the directory of the history, when it differs from the newest one: only the newest are kept, as many as the limit of the history says. The schema is saved beside the config, which names it, for an editor to check the config by.
- [**ConfigHistory**](./src/ConfigHistory.ts): Copies of a config file in a directory, each named by the local time it was taken, as `'2026-12-09_19-30-02'` with the extension of the file. Only the newest are kept.
- [**JsonFileStrategy**](./src/JsonFileStrategy.ts): Strategy for loading and saving configuration data as JSON files. The file is read once when it is loaded: a save after it writes only data that differs from what was read, without another look at the file. With a JSON Schema of the data, that schema is saved beside the file, and the file names it by its `'$schema'` property: an editor that reads it, as VS Code, describes, completes and checks the file as it is written. What is loaded is then without that property.
- [**SchemaConfigStrategy**](./src/SchemaConfigStrategy.ts): Strategy for validating configuration data against a TypeBox schema and applying default values.

Types:

- [**ConfigDataStrategy**](./src/types/ConfigDataStrategy.ts): Where a config is kept: how its content is loaded and saved.
- [**ConfigValidationStrategy**](./src/types/ConfigValidationStrategy.ts): How the content of a config is checked, and filled in with its defaults.

<!-- EXPORTS_END -->

## Installation

```bash
npm install @bemoje/config
```

## Features

- Schema-validated configuration with TypeBox
- Automatic default value merging
- JSON file persistence
- Singleton pattern per filepath
- The JSON file handling and the schema validation are usable on their own

## Usage

### Basic Configuration

```ts
import { ConfigFile } from '@bemoje/config'
import { Type } from '@sinclair/typebox'

const schema = Type.Object({
  port: Type.Number({ default: 3000 }),
  host: Type.String({ default: 'localhost' }),
  debug: Type.Boolean({ default: false }),
})

const config = new ConfigFile(schema, './config.json')

// Load config (creates file with defaults if it doesn't exist)
const data = config.load()
// => { port: 3000, host: 'localhost', debug: false }

// Update config
config.update((current) => ({ ...current, port: 8080, debug: true }))
```

### The strategies on their own

`ConfigFile` reads and writes by `JsonFileStrategy` and validates by `SchemaConfigStrategy`:

```ts
import { JsonFileStrategy } from '@bemoje/config'

// JSON file strategy handles read/write
const dataStrategy = new JsonFileStrategy<MyConfig>('./config.json')
dataStrategy.load() // => parsed JSON, undefined without a file, throws for invalid JSON
dataStrategy.save({ port: 3000 })
```

```ts
import { SchemaConfigStrategy } from '@bemoje/config'
import { Type } from '@sinclair/typebox'

const schema = Type.Object({ name: Type.String(), version: Type.String({ default: '1.0.0' }) })

const validation = new SchemaConfigStrategy(schema)

// Validate data
validation.isValid({ name: 'app', version: '2.0.0' }) // => true

// Apply defaults to partial data
validation.applyDefaults({ name: 'app' })
// => { name: 'app', version: '1.0.0' }
```
