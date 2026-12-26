---
'@bemoje/path': minor
---

New `PathTrieMap` keeps a value for each path, and `find` returns everything at a path and below it. A path is a string or segments, split as `toPathArray` does, so `./a//b/../c/` and `a/c` are one path. Segments are for relative paths; an absolute one is given as a string. `updateAll` replaces every value. `JSON.stringify(trie)` saves a trie, and `PathTrieMap.from(JSON.parse(json), revive)` loads it, where the optional `revive` makes each value from the parsed one. `TrieNode` is the type of the `root` in what is parsed.
