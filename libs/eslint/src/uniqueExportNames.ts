import { createRule } from './createRule'
import fs from 'node:fs'
import { namedExports } from './internal/namedExports'
import path from 'node:path'

/** How long a listing of the files is used before the files are listed again, in milliseconds. */
const MAX_AGE = 5000

/** A file that is never counted: an index, and a file with a semantic extname prefix (`foo.test.ts`, `foo.d.ts`). */
const NEVER_COUNTED = /^index\.[^.]+$|\.(?:test|spec|example|benchmark|temp|wip|d)\./

/** The listings of the files, by the cwd and the globs they are from, with the time each was made. */
const listings = new Map<string, { time: number; byName: Map<string, string[]> }>()

/**
 * Require every file that the globs of the option `files` name to have a name that no other of those files has, in
 * another folder. A file exports the name it has (`src/foo.ts` exports `foo`), so two files of the same name are two
 * exports of the same name: with globs of the files in `src/` and `src/types/` of every lib, no two libs export the same
 * name. The name of a file is its base name without the extension, and case counts (`Timer` and `timer` are two names).
 * An `index` file and a file with a semantic extname prefix (`.test.`, `.spec.`, `.example.`, `.benchmark.`, `.temp.`,
 * `.wip.`, `.d.`) are never counted. The globs are from ESLint's cwd, and a glob that starts with `!` leaves files out.
 * The rule reads file names only, never the other files. It lists the files once per lint run, and again when the
 * listing is older than five seconds, so an editor sees a file that was added or renamed.
 */
export const uniqueExportNames = createRule<[{ files: string[] }], 'duplicate-export-name'>({
  name: 'unique-export-names',
  meta: {
    docs: { description: 'Require the files that export the names of a project to have names that no other has' },
    messages: {
      'duplicate-export-name':
        '"{{name}}" is also exported by {{others}}. A name is exported by one file only: rename one of them.',
    },
    type: 'problem',
    schema: [
      {
        type: 'object',
        properties: { files: { type: 'array', items: { type: 'string' } } },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [{ files: [] }],

  create(context, [{ files }]) {
    return {
      Program(program) {
        if (!files.length) {
          return
        }
        // A relative filename is from the cwd, as the Linter of ESLint's API takes it
        const filename = path.resolve(context.cwd, context.physicalFilename)
        const self = path.relative(context.cwd, filename).replaceAll('\\', '/')
        const name = path.posix.basename(self, path.posix.extname(self))
        const sameName = listFiles(context.cwd, files).get(name) ?? []
        const others = sameName.filter((other) => {
          return path.posix.dirname(other) !== path.posix.dirname(self)
        })
        if (!sameName.includes(self) || !others.length) {
          return
        }

        // On the export that has the file's name, where the file has one
        const sourceCode = context.sourceCode
        const exported = namedExports(program, sourceCode).find((named) => {
          return named.name === name
        })
        context.report({
          data: { name, others: others.sort().join(', ') },
          loc: (exported?.node ?? sourceCode.getFirstToken(program) ?? program).loc,
          messageId: 'duplicate-export-name',
        })
      },
    }
  },
})

/**
 * The files that the globs name, from cwd and with forward slashes, by their names: from the listing of the globs if it
 * is newer than MAX_AGE, else from a new one.
 */
function listFiles(cwd: string, globs: string[]): Map<string, string[]> {
  const key = JSON.stringify([cwd, globs])
  const listing = listings.get(key)
  const now = Date.now()
  if (listing && now - listing.time < MAX_AGE) {
    return listing.byName
  }

  const include = globs.filter((glob) => {
    return !glob.startsWith('!')
  })
  const exclude = globs
    .filter((glob) => {
      return glob.startsWith('!')
    })
    .map((glob) => {
      return glob.slice(1)
    })
  const byName = new Map<string, string[]>()
  for (const file of new Set(fs.globSync(include, { cwd, exclude }))) {
    const base = path.basename(file)
    if (!NEVER_COUNTED.test(base)) {
      const name = base.slice(0, base.length - path.extname(base).length)
      byName.set(name, [...(byName.get(name) ?? []), file.replaceAll('\\', '/')])
    }
  }
  listings.set(key, { time: now, byName })
  return byName
}
