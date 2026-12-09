---
'@bemoje/config': minor
---

`ConfigFile` saves its schema as JSON Schema beside the config (`schemaFilepath`: `config.json` has `config.schema.json`), and the config names it by `$schema`, so an editor such as VS Code describes, completes and checks it. `load` saves the schema first, also when the config is not valid. `load` and `restore` give the config without `$schema`.
