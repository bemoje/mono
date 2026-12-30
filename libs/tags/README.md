# @bemoje/tags

## Use

```ts
const index = indexTags(tags, paths) // each path tagged once
filesTagged(index, 'ts', '!test', or('source', 'config'))
tagsOf(index, 'src/a.ts')
untaggedFiles(index)
isTagged(tags, 'src/a.ts', 'test') // one path, no index
globsOf(tags, 'code', '!ignored') // a query as globs, for a tool that takes globs only
```

## Exports

<!-- EXPORTS_START generated, overwritten -->

- [**and**](./src/and.ts): An argument of a query that selects what all of its arguments select: `{ and: [...] }`. For use inside a group of alternatives: at the top of a query, several arguments already select what all of them select.
- [**areDisjoint**](./src/areDisjoint.ts): Whether no path is in both lists.
- [**areTagsDisjoint**](./src/areTagsDisjoint.ts): Whether no path of the index has both tags: in this index, the one rules the other out (`'lib'` and `'app'`).
- [**countFilesByTag**](./src/countFilesByTag.ts): The number of paths of each tag, every tag of the set a key. With `paths`, of only those of them in the index.
- [**defineTags**](./src/defineTags.ts): A set of tags, typed by their names: each key is a tag, and a definition or a query that names a tag that is not one of them does not compile. Nothing is checked when it runs: what is wrong with a definition is listed among the problems of the set, never thrown.
- [**differenceOf**](./src/differenceOf.ts): The paths of a list that none of the others has, each once, in its order.
- [**filesByTag**](./src/filesByTag.ts): The paths of each tag, in the order of the index, every tag of the set a key (one with no path has an empty list): the paths grouped by tag, a path under each tag it has. With `paths`, only those of them that are in the index.
- [**filesTagged**](./src/filesTagged.ts): The paths of the index that a query selects, in the order of the index: those that have every argument's tag, without those of a `!name`, with `{ or: [...] }` and `{ and: [...] }` for any and all. No argument selects every path.
- [**formatTagDefinition**](./src/formatTagDefinition.ts): A definition of a tag as one line to read: its globs as written, then the names of other tags, each list after its key (`'any'`, `'all'`, `'not'`). What the tag means in words is left out.
- [**formatTagQuery**](./src/formatTagQuery.ts): A query as words, as they are typed on a command line, where it can be said so: `ts !test source+config`. A group of alternatives that are not all names is written `'or(...)'`, and a group of which all must hold `'and(...)'`, with a comma and a space between their arguments.
- [**globsOf**](./src/globsOf.ts): The globs of a query as the tags write them, for the config of a tool that takes patterns only, such as ESLint or vitest: no glob is made, those written are put together. A tag has the globs of its files (its `!` globs as excludes, after the others), those of the tags in its `'any'`, and the globs of the tags in its `'not'` as excludes; a query those of an argument or a group of alternatives, and of each `!name` as excludes. Where nothing is taken, every path is (`**`). There are no globs for an `'all'`, or a group of which all must hold (the files of two tags at once), for an `!` glob that a later glob takes back from, and for a part of an `'any'` or of a group of alternatives that leaves out with `!` what another part takes: the value says which. Then declare a tag that says the files with globs.
- [**indexTags**](./src/indexTags.ts): Tags each path once, with every tag of the set: the index that the questions about many paths are answered from. Each path is taken once, in the order given.
- [**intersectionOf**](./src/intersectionOf.ts): The paths of the first list that every other list has too, each once, in its order. No list: none.
- [**isSubsetOf**](./src/isSubsetOf.ts): Whether every path of the first list is in the second. An empty list is in every list.
- [**isTagSubset**](./src/isTagSubset.ts): Whether every path of the index that has one tag has the other too: in this index, the one implies the other (`'test'` and `'ts'`). A tag with no path is a subset of every tag.
- [**isTagged**](./src/isTagged.ts): Whether one path is selected by a query, asked of the tags without an index: for a single path, where an index of every path is not at hand. For many paths, index them once.
- [**or**](./src/or.ts): An argument of a query that selects what any of its arguments selects: `{ or: [...] }`, which can be written as such too, so a config file can do without an import.
- [**parseTagQuery**](./src/parseTagQuery.ts): A query written as words, as on a command line, where nothing has to be quoted: each word an argument, a tag's name or `!name`, and words joined by `+` alternatives. `ts !test lib source+config` is `['ts', '!test', 'lib', or('source', 'config')]`. A name that is not among `names` (when given) is a problem, and selects nothing; an empty word is left out with one.
- [**tagProblems**](./src/tagProblems.ts): What is wrong with the definitions of a set of tags, each one line that names the tag: a definition of the wrong form or with a key a tag does not have, a name in `'any'`, `'all'` or `'not'` that is no tag, tags that are made of each other in a cycle, a tag that says nothing. Each such tag goes on with no path, or without what is wrong. Empty when nothing is.
- [**tagsOf**](./src/tagsOf.ts): The tags of a path, in the order of the set's names. Empty for a path that has none, and for one that is not in the index.
- [**tagsReachedBy**](./src/tagsReachedBy.ts): Every tag that a query depends on: those it names, and those their definitions are made of, however deep (through `'any'`, `'all'` and `'not'`), each once, in the order they are reached. With it a caller knows which facts decide what a query selects, such as the file a tag of a function is read from.
- [**unionOf**](./src/unionOf.ts): Every path of any of the lists, each once, in the order first found.
- [**untaggedFiles**](./src/untaggedFiles.ts): The paths of the index that have no tag, in its order: what the tags do not explain. A tag that every path has (a fact such as being in git) explains nothing: name it in `ignore`, and a path that has only such tags is untagged.

Types:

- [**TagDefinition**](./src/types/TagDefinition.ts): What a tag is: a glob, a list of globs, or an object, which can also be made of other tags. The list of files is read for a path the way a .gitignore is read: in order, each glob that matches decides, a later one over an earlier one, and a glob with `!` in front takes the path out again (`['.changeset/*.md', '!.changeset/README.md']`). The tag has the paths of its files and of the tags in its `'any'` (every path, when it has neither), of those only the ones every tag in its `'all'` has, and of those the ones no tag in its `'not'` has. A tag that says none of them has no path, and is a problem. Globs are minimatch's, with `dot: true`.
- [**TagGlobs**](./src/types/TagGlobs.ts): The globs of a query as they are written in the tags: the paths that a glob to include matches and none to exclude does, as the config of a tool takes them, or why the query has no globs.
- [**TagIndex**](./src/types/TagIndex.ts): A list of paths, each tagged once: what the functions that answer about many paths read.
- [**TagProblem**](./src/types/TagProblem.ts): Something in the definitions of tags that cannot be taken as it is: a definition of the wrong form, a name of a tag that is not there, tags that are made of each other in a cycle, a tag that says nothing. The tag goes on as well as it can: a name that is not there is a tag with no path, as is a tag in a cycle and one of the wrong form. Nothing throws.
- [**TagQuery**](./src/types/TagQuery.ts): One argument of a query of tags: a tag's name (the paths it has), the name with `!` in front (the paths it has not), or a group: `{ or: [...] }` the paths that any of its arguments selects, `{ and: [...] }` those that all of them select, for use inside the former. Several arguments, as functions take them, select what all of them select. There is no more to the language: no wildcard over the names of tags, and `!` only in front of a name.
- [**Tags**](./src/types/Tags.ts): A set of tags: the definitions, and the names of the tags. What every other function of the lib takes.

<!-- EXPORTS_END -->
