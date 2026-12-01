---
'@bemoje/devkit': patch
---

`create-libs-workspace`:

- It writes the files of a new lib from the templates in `devkit.config.json`. It wrote the built-in templates, whatever the config file said.
- The package.json of a new lib has a `publishConfig` with the npm scope, next to `"private": true`. The lib is published once `"private"` is taken out, under that scope.
