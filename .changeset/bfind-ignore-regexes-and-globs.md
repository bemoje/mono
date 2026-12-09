---
'@bemoje/bfind': major
---

The config ignores by regexes and by globs, of directory paths and names, file paths and names, and file extensions: `ignoreDirpathsRegex`, `ignoreDirpathsGlob`, `ignoreDirnamesRegex`, `ignoreDirnamesGlob`, `ignoreFilepathsRegex`, `ignoreFilepathsGlob`, `ignoreFilenamesRegex`, `ignoreFilenamesGlob`, `ignoreFileExtensionsRegex`, `ignoreFileExtensionsGlob`. These replace `ignoreDirpaths`, `ignoreFilepaths` and `ignoreFileExtensions`, which are no longer read. `rootdirs` takes globs as well as paths, and is the home directory in a new config, which also ignores no file extension.
