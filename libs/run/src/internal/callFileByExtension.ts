import type { Options } from 'execa'
import type { SyncOptions } from 'execa'
import callNode from './callNode'
import callPosixShell from './callPosixShell'
import callPowerShell from './callPowerShell'
import findTsxLoaderInstalledFromFolder from './findTsxLoaderInstalledFromFolder'
import fs from 'node:fs'
import path from 'node:path'

/**
 * The execa call that runs a file by what its extension says. A file of no such extension (`.exe`, `.cmd`, a file with
 * a shebang) is started itself: execa runs a .cmd or .bat file by cmd.exe, each argument escaped.
 *
 * @throws {Error} If the file is not there, or a TypeScript file is run where tsx is not installed.
 */
export default function callFileByExtension<OptionsType extends Options | SyncOptions>(
  file: string,
  args: readonly string[],
  options: OptionsType,
  cwd: string
): { file: string; fileArguments: readonly string[]; options: OptionsType; orphansWhatItStarts?: boolean } {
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
      return callNode(fullPath, args, options, ['--import', findTsxLoaderInstalledFromFolder(cwd)])
    }
    case '.sh':
    case '.bash': {
      return callPosixShell('bash', { file: fullPath }, args, options)
    }
    case '.ps1': {
      return callPowerShell({ file: fullPath }, args, options)
    }
    default: {
      return { file: fullPath, fileArguments: args, options }
    }
  }
}
