---
'@mono/composition': patch
---

- The built declaration file could import a type from a path inside `node_modules/type-fest`, which does not resolve in a project that installs the package. `OptionsConfigurator` now declares that type (`SetOptional`) itself.
- Raised the lowest accepted versions of `@sinclair/typebox` (0.34.52), `es-toolkit` (1.53.2) and `mnemonist` (0.40.8).
