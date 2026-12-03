import upath from 'upath'

/**
 * How to start yarn with the given arguments: when corepack started the yarn that runs this (COREPACK_ROOT is set),
 * this node with the JavaScript file of that yarn; otherwise the `yarn` on the PATH, which on Windows is a .cmd file
 * that only a shell can start (start it with cross-spawn, or `runChild`, which uses it). `runYarn` runs it and waits.
 */
export function getYarnCommand(args: readonly string[]): { command: string; args: string[] } {
  const { COREPACK_ROOT } = process.env
  return COREPACK_ROOT
    ? { command: process.execPath, args: [upath.join(COREPACK_ROOT, 'dist', 'yarn.js'), ...args] }
    : { command: 'yarn', args: [...args] }
}
