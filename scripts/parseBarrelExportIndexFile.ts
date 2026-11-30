import fs from 'fs-extra'

export function parseBarrelExportIndexFile(): string[] {
  return (fs.existsSync('src/index.ts') ? fs.readFileSync('src/index.ts', 'utf8').split('\n') : [])
    .filter((line) => line.startsWith('export * from '))
    .map((line) =>
      line
        .split('export * from ')[1]
        .slice(1)
        .replaceAll(/["';]+$/g, '')
    )
    .concat('./index')
    .map((file) => `${file.replace(/^\./, 'src')}.ts`)
}
