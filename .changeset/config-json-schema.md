---
'@bemoje/config': minor
---

`JsonFileStrategy` takes a JSON Schema of the data: it saves it beside the file (`schemaFilepath`: `config.json` has `config.schema.json`), the file names it by `$schema`, and what is loaded is without it. `ConfigFile` gives it its schema, so an editor such as VS Code describes, completes and checks the config. The schema is saved before the config is loaded, also when the config is not valid. `ConfigDataStrategy.load` takes the path of another file to load, which `ConfigFile.restore` uses.
