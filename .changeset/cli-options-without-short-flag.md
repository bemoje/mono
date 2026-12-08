---
'@bemoje/cli': minor
'@bemoje/devkit': patch
---

An option may be written without a short flag: `addOption('--no-files')`, `addOption('--path [p]')`. `parseOptionFlags` gives `short: undefined` for one.
