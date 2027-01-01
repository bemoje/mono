import { createRequire } from 'node:module'
import fs from 'node:fs'
import os from 'node:os'
import { pathToFileURL } from 'node:url'
import upath from 'upath'

/**
 * Makes a temp directory with a program of the name that runs the TypeScript file, for bash and PowerShell, and
 * returns the directory: `bin` in it is for the PATH.
 */
export function makeProgramDir(name: string, entryFilepath: string): string {
  const dirpath = upath.toUnix(fs.realpathSync.native(fs.mkdtempSync(upath.join(os.tmpdir(), 'completion-'))))
  const loader = pathToFileURL(createRequire(import.meta.url).resolve('tsx')).href
  const words = [upath.toUnix(process.execPath), '--import', loader, upath.toUnix(entryFilepath)]
  fs.mkdirSync(`${dirpath}/bin`)
  const quoted = words
    .map((word) => {
      return `'${word}'`
    })
    .join(' ')
  fs.writeFileSync(`${dirpath}/bin/${name}`, `#!/bin/sh\nexec ${quoted} "$@"\n`)
  fs.chmodSync(`${dirpath}/bin/${name}`, 0o755)
  fs.writeFileSync(`${dirpath}/bin/${name}.ps1`, `& ${quoted} $args\nexit $LASTEXITCODE\n`)
  return dirpath
}
