import type { Logger } from '@bemoje/node/createLogger'
import type { RepoReport } from '../lib/repoReport'
import colors from 'ansi-colors'
import { createRepoReport } from '../lib/repoReport'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'

/** The options of `dk repo`. */
export interface RepoOptions {
  /** List the files, where only their number is printed without it. */
  files?: boolean
  /** Print the report as JSON. */
  json?: boolean
}

/**
 * `dk repo`: prints what the repo says of itself in its repo.config.ts and what follows from it, as the tasks of
 * `dk run` have it (`createRepoReport`): the config files by what they configure, the ignore files by the tools that
 * honour them, the semantic extname prefixes, the tests and the coverage, devkit's settings; every config file, the
 * workspaces with their kind, what the ignore files leave out; and the files of each tool and those that decide its
 * result. The lists of files are counted, and listed with `files`. With `json`, the report as JSON. Each problem of the
 * config it read is a warning first, and the report is printed all the same. A repo without a repo.config.ts is told
 * so, with exit code 1.
 */
export async function repoAction(
  opts: RepoOptions,
  { logger }: { logger: Pick<Logger, 'error' | 'warn'> }
): Promise<void> {
  let report
  try {
    report = await createRepoReport(getRepoRootDirpath())
  } catch (error) {
    logger.error(colors.red((error as Error).message))
    process.exitCode = 1
    return
  }
  for (const { message } of report.problems) {
    logger.warn(message)
  }
  const isListed = !!opts.files
  const lines = opts.json
    ? [JSON.stringify(isListed ? report : counted(report), null, 2)]
    : [...declared(report), '', ...derived(report, isListed), '', ...ofTools(report, isListed)]
  for (const line of lines) {
    console.log(line)
  }
}

/** What repo.config.ts declares. */
function declared({ root, config, configFileNames }: RepoReport): string[] {
  const { vitest } = config.tools
  const toolsOf = (['eslint', 'prettier', 'knip'] as const).map(
    (name) => [name, config.tools[name].ignoredBy] as const
  )
  const ignoreFiles = [...new Set(toolsOf.flatMap(([, files]) => files))]
  const globsOf = ({ include, exclude }: { include: string[]; exclude: string[] }) =>
    [...include, ...exclude.map((glob) => `!${glob}`)].join(' ')
  const settings = Object.entries(config.devkit?.templates ?? {}).flatMap(([kind, templates]) =>
    Object.entries(templates ?? {}).map(([name, value]) => [
      `templates.${kind}.${name}`,
      Array.isArray(value)
        ? count(value.length, 'line')
        : typeof value === 'string'
          ? value
          : JSON.stringify(value),
    ])
  )
  return [
    `repo.config.ts of ${root}`,
    '',
    'Config files, by what they configure: in the root | in each workspace',
    ...columns(
      Object.entries(configFileNames).map(([key, names]) => [
        key,
        [...names.root, ...(names.workspace.length ? ['|', ...names.workspace] : [])].join(' '),
      ])
    ),
    'Ignore files, by the tools that honour them',
    ...(ignoreFiles.length
      ? columns(
          ignoreFiles.map((file) => [
            file,
            toolsOf
              .filter(([, files]) => files.includes(file))
              .map(([name]) => name)
              .join(' '),
          ])
        )
      : ['  none']),
    'Semantic extname prefixes',
    ...columns(
      Object.entries(config.semanticExtnamePrefixes).map(([prefix, meaning]) => [`.${prefix}.`, meaning])
    ),
    ...columns(
      [
        ['Tests', globsOf(vitest.tests)],
        ['Coverage', globsOf(vitest.coverage)],
      ],
      { indent: '' }
    ),
    'devkit, where it differs from its built-in settings',
    ...(settings.length ? columns(settings) : ['  nothing: every setting is the built-in one']),
  ]
}

/** What follows from what repo.config.ts declares. */
function derived({ configFiles, workspaces, ignored, testReads }: RepoReport, isListed: boolean): string[] {
  const all = Object.values(configFiles).flat()
  return [
    `Config files: ${all.length}${isListed ? '' : ' (--files lists them)'}`,
    ...columns(
      Object.entries(configFiles).map(([key, files]) => [key, isListed ? files.join(' ') : String(files.length)])
    ),
    `Workspaces: ${workspaces.length}`,
    ...columns(workspaces.map(({ path, name, kind }) => [path, kind ?? 'no kind', name])),
    ...Object.entries(ignored).flatMap(([file, globs]) => [
      `Left out by ${file}: ${count(globs.length, 'glob')}`,
      ...globs.map((glob) => `  ${glob}`),
    ]),
    `Tests that say what they read without importing it: ${Object.keys(testReads).length}`,
  ]
}

/** The files of each tool and those that decide its result: their numbers, or the lists. */
function ofTools({ tools }: RepoReport, isListed: boolean): string[] {
  if (!isListed) {
    return [
      'Files of each tool (--files lists them)',
      ...columns(
        [
          ['tool', 'files', 'decided by'],
          ...Object.entries(tools).map(([name, tool]) => [
            name,
            String(tool.files.length),
            String(tool.config.length),
          ]),
        ],
        { right: [1, 2] }
      ),
    ]
  }
  return [
    'Files of each tool',
    ...Object.entries(tools).flatMap(([name, { globs, files, config }]) => [
      `${name}: ${count(files.length, 'file')}, from ${globs.files.join(' ')}`,
      ...files.map((file) => `  ${file}`),
      `${name}: ${count(config.length, 'file')} ${config.length === 1 ? 'decides' : 'decide'} its result, from ${globs.config.join(' ')}`,
      ...config.map((file) => `  ${file}`),
    ]),
  ]
}

/** The report with the number of files in place of each list of files, for JSON. */
function counted(report: RepoReport) {
  return {
    ...report,
    configFiles: Object.values(report.configFiles).flat().length,
    tools: Object.fromEntries(
      Object.entries(report.tools).map(([name, tool]) => [
        name,
        { globs: tool.globs, files: tool.files.length, config: tool.config.length },
      ])
    ),
  }
}

/** `1 line`, `2 lines`. */
function count(n: number, noun: string): string {
  return `${n} ${noun}${n === 1 ? '' : 's'}`
}

/**
 * Rows as lines of aligned columns, three spaces between them: each column as wide as its widest cell, the columns of
 * `right` aligned to the right, and no space after the last.
 */
function columns(rows: string[][], { indent = '  ', right = [] as number[] } = {}): string[] {
  const widths = rows[0].map((_, column) => Math.max(...rows.map((row) => row[column].length)))
  return rows.map(
    (row) =>
      indent +
      row
        .map((cell, column) => {
          if (right.includes(column)) {
            return cell.padStart(widths[column])
          }
          return column === row.length - 1 ? cell : cell.padEnd(widths[column])
        })
        .join('   ')
  )
}
