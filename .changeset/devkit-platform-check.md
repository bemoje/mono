---
'@bemoje/devkit': minor
---

New command `platform-check`: it checks the platform each lib declares in its package.json, `"devkit": { "platform": "node" }` or `"neutral"`, against what ties the lib to node, read from its source.

- A lib is tied to node when a source file imports a node built-in (also as a type), when it imports a package from which a built-in is reached as a browser bundler resolves it, when its source does not typecheck without node's types (`process`, `Buffer`, `NodeJS.Timeout`), or when it imports from another lib that is tied to node.
- It exits with 1 when a lib declared `neutral` is tied to node, with the files and the chain of imports that tie it, or when a declaration is not one of the two values.
- A lib that declares nothing gets a warning and never fails the check: with what ties it to node, or that it can be declared `neutral`.

`wow such-command` takes `--age` and `--friends` as optional again.
