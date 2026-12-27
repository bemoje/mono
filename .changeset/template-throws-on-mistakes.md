---
'@bemoje/template': major
---

Breaking: `Template` now throws where it went on without a word.

- `new Template` throws for a placeholder that has no option in `optionsSchema`, also every placeholder when there is no schema, instead of rendering the text `undefined`.
- `render` and `renderString` throw a `SchemaValidationError` for a value that is not of its option's type, such as a number or `null` for a string, or an object with a part missing, instead of rendering the default or the empty value. A left-out or `undefined` option renders as before.
