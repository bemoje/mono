import fs from 'fs-extra'
import upath from 'upath'
import { glob } from 'glob'
import { forEachAsync } from '@bemoje/iter/forEachAsync'
import { runFile } from '@bemoje/run/runFile'

const args = process.argv.slice(2)

const opts = Object.fromEntries(
  args
    .filter((a) => {
      return a.startsWith('--')
    })
    .map((a) => {
      return [a.slice(2), true]
    })
) as {
  verbose?: boolean
}

const globs = args.filter((a) => {
  return !a.startsWith('--')
})

const files = (await glob(globs)).flat().filter((file) => {
  return file.endsWith('.example.ts')
})

if (files.length === 0) {
  console.error(
    '❌ ' +
      'No files found. Got globs: [ ' +
      globs
        .map((g) => {
          return "'" + g + "'"
        })
        .join(', ') +
      ' ]'
  )
  process.exit(1)
}

if (opts.verbose) {
  console.log('Files found:', files.length)
}

const tmpDir = '.temp/runExample'
await fs.remove(tmpDir)

await forEachAsync(
  files,
  async (file) => {
    file = upath.normalizeSafe(file)
    const lib = file.split('/')[1]!
    const basename = upath.basename(file)
    const exp = basename.split('.')[0]!

    const content = await fs.readFile(file, 'utf8')
    const lines = content.trim().split('\n')

    const imports = lines
      .filter((line) => {
        return line.startsWith(`import `) && !line.includes(exp)
      })
      .join('\n')
      .trim()

    const example = lines
      .filter((line) => {
        return !line.startsWith(`import `)
      })
      .join('\n')
      .trim()

    const code = [
      `import assert from 'assert'`,
      `import { ${exp} } from '@bemoje/${lib}/${exp}'`,
      `${imports}`,
      `const result = (${example})`,
      `console.log(result)`,
      `assert(result)`,
    ]

    const tmpFile = upath.joinSafe(tmpDir, basename)
    await fs.outputFile(tmpFile, code.join('\n'))

    const res = await runFile(tmpFile, [], {
      stdout: 'pipe',
      stderr: 'inherit',
      reject: false,
      lines: true,
      onLine: !opts.verbose
        ? undefined
        : (line, stream) => {
            if (stream === 'stdout') {
              console.log('[' + exp + ']:', line)
            }
          },
    })

    if (!res.exitCode) {
      await fs.remove(tmpFile)
      console.log('✅', file)
    } else {
      process.exitCode = res.exitCode
      console.error('❌ ' + file + ' (' + tmpFile + ')')
    }
  },
  { concurrency: 15 }
)

process.exit(process.exitCode)
