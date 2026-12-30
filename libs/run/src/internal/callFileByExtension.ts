import type { Options } from 'execa'
import type { SyncOptions } from 'execa'
import { callInterpreterOfShebang } from './callInterpreterOfShebang'
import { callNode } from './callNode'
import { callPosixShell } from './callPosixShell'
import { callPowerShell } from './callPowerShell'
import { canSystemStartFileItself } from './canSystemStartFileItself'
import { cwdOfChild } from './cwdOfChild'
import { findTsxLoaderInstalledFromDirectory } from './findTsxLoaderInstalledFromDirectory'
import fs from 'node:fs'
import path from 'node:path'
import { platform } from './platform'
import { readShebangOfFile } from './readShebangOfFile'

/**
 * The execa call that runs a file by what its extension says. A file of no such extension is run by the interpreter
 * its shebang names, on every system; with no shebang it is started itself where the system can (`.exe`, `.cmd`:
 * execa runs a .cmd or .bat file by cmd.exe, each argument escaped). A relative path is taken from cwd.
 *
 * @throws If the file is not there, is no program the system starts, or what runs it is not there: the
 * interpreter of its shebang, or tsx for a TypeScript file.
 */
export function callFileByExtension<OptionsType extends Options | SyncOptions>(
  file: string,
  args: readonly string[],
  options: OptionsType
): { file: string; fileArguments: readonly string[]; options: OptionsType; orphansWhatItStarts?: boolean } {
  const cwd = cwdOfChild(options)
  const fullPath = path.resolve(cwd, file)
  if (!fs.existsSync(fullPath)) {
    throw new Error(`The file ${fullPath} is not found.`)
  }
  switch (path.extname(fullPath).toLowerCase()) {
    case '.js':
    case '.mjs':
    case '.cjs': {
      return callNode(fullPath, args, options, [])
    }
    case '.ts':
    case '.mts':
    case '.cts': {
      return callNode(fullPath, args, options, ['--import', findTsxLoaderInstalledFromDirectory(cwd)])
    }
    case '.sh':
    case '.bash': {
      return callPosixShell('bash', { file: fullPath }, args, options)
    }
    case '.ps1': {
      return callPowerShell({ file: fullPath }, args, options)
    }
    default: {
      const shebang = readShebangOfFile(fullPath)
      if (shebang) {
        return callInterpreterOfShebang(fullPath, shebang, args, options)
      }
      if (!canSystemStartFileItself(fullPath, options)) {
        throw new Error(
          platform.isWindows()
            ? `The file ${fullPath} is not a program that Windows starts: it has no shebang, and its extension is not one of PATHEXT.`
            : `The file ${fullPath} is not a program that the system starts: it has no shebang, and no exec bit.`
        )
      }
      return { file: fullPath, fileArguments: args, options }
    }
  }
}
