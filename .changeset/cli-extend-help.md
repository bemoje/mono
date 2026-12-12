---
'@bemoje/cli': major
'@bemoje/bfind': patch
'@bemoje/devkit': patch
---

`helpConfiguration()` is renamed `extendHelp()`, and its callback is required. `setHelp()` is removed: replace a method of the `Help` in `extendHelp()` in place of a `Help` of your own. `setHelpSettings({ recursive: true, ... })` sets the settings of the help (`HelpSettings`), as `Help.setSettings()` does.
