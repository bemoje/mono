import fs from 'node:fs'

/**
 * The interpreter that the shebang of a file names, by its base name, and the arguments the shebang gives it; undefined
 * for a file with no shebang. `#!/usr/bin/env node` and `#!/usr/bin/node` are both `node`, and
 * `#!/usr/bin/env -S deno run -A` is `deno` with `run -A`.
 */
export default function readShebangOfFile(
  file: string
): { interpreter: string; interpreterArguments: string[] } | undefined {
  // The start of the file only: a native executable can be large
  const start = Buffer.alloc(256)
  const fd = fs.openSync(file, 'r')
  let length = 0
  try {
    length = fs.readSync(fd, start, 0, start.length, 0)
  } finally {
    fs.closeSync(fd)
  }
  const line = start.toString('utf8', 0, length).split(/\r?\n/)[0]
  if (!line.startsWith('#!')) {
    return undefined
  }
  const [command, ...rest] = line.slice(2).trim().split(/\s+/)
  const words =
    baseNameOf(command) === 'env'
      ? rest.slice(['-S', '--split-string'].includes(rest[0]) ? 1 : 0)
      : [command, ...rest]
  const [interpreter, ...interpreterArguments] = words
  return interpreter ? { interpreter: baseNameOf(interpreter), interpreterArguments } : undefined
}

/** The last part of a path, by `/` or `\`. */
function baseNameOf(file: string): string {
  return file.split(/[\\/]/).at(-1)!
}
