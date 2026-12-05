---
'@bemoje/devkit': patch
---

`build-app` and `build-lib` pack the build with `npm pack` themselves and give publint the tarball. publint started npm before, and with tinyexec 1.5.0 that fails on Windows (`Cannot find module ...\node_modules\npm\bin\npm-cli.js`), so every build failed its publint check.
