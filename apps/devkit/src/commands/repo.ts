import type { Logger } from '@bemoje/node/Logger'
import type { RepoProgram } from '@bemoje/monorepo/RepoProgram'
import type { RepoReport } from '../lib/repoReport'
import colors from 'ansi-colors'
import { createRepoReport } from '../lib/repoReport'
import { filesTagged } from '@bemoje/tags/filesTagged'
import { formatTagQuery } from '@bemoje/tags/formatTagQuery'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { isTagged } from '@bemoje/tags/isTagged'
import { loadRepoGlobs } from '../lib/repoGlobs'
import { loadRepoIndex } from '../lib/repoReport'
import { parseTagQuery } from '@bemoje/tags/parseTagQuery'
import upath from 'upath'

/** The options of `dk reports repo`. */
export interface RepoOptions {
  /** List the files, where only their number is printed without it. */
  files?: boolean
  /** Print it as JSON. */
  json?: boolean
}

type Context = { logger: Pick<Logger, 'error' | 'warn'> }

/**
 * `dk reports repo`: prints what the repo says of itself in its repo.config.ts and what follows from it, as the tasks of
 * `dk run` have it (`createRepoReport`): every tag with what it means, its definition and the number of files of the
 * repo that have it, the tags devkit provides, the placeholders, the files git holds that no tag takes, the query and
 * the config of each tool, the programs devkit starts and how, devkit's settings, the workspaces with their kind; and the files of each tool and those
 * that decide its result. The lists of files are counted, and listed with `files`. With `json`, the report as JSON.
 * Each problem of the config it read is a warning first, and the report is printed all the same. A repo without a
 * repo.config.ts is told so, with exit code 1.
 */
export async function repoAction(opts: RepoOptions, { logger }: Context): Promise<void> {
  const report = await orExit(() => createRepoReport(getRepoRootDirpath()), logger)
  if (!report) {
    return
  }
  for (const { message } of report.problems) {
    logger.warn(message)
  }
  const isListed = !!opts.files
  const lines = opts.json
    ? [JSON.stringify(isListed ? report : counted(report), null, 2)]
    : [...declared(report, isListed), '', ...derived(report), '', ...ofTools(report, isListed)]
  for (const line of lines) {
    console.log(line)
  }
}

/**
 * `dk reports repo tags <file...>`: prints the tags of each file, a path from the repo root, one line each. A file need not be
 * there: the tags are asked of its path. With `json`, an object of each file and its tags.
 */
export async function repoTagsAction(files: string[], opts: RepoOptions, { logger }: Context): Promise<void> {
  const globs = await orExit(() => loadRepoGlobs(getRepoRootDirpath()), logger)
  if (!globs) {
    return
  }
  for (const { message } of globs.problems) {
    logger.warn(message)
  }
  const { tags } = globs.tags
  const byFile = Object.fromEntries(
    files.map((file) => {
      const path = upath.normalize(file)
      return [path, tags.names.filter((name) => isTagged(tags, path, name))]
    })
  )
  const lines = opts.json
    ? [JSON.stringify(byFile, null, 2)]
    : columns(
        Object.entries(byFile).map(([file, names]) => [file, names.join(' ') || '(no tag)']),
        { indent: '' }
      )
  for (const line of lines) {
    console.log(line)
  }
}

/**
 * `dk reports repo files <query...>`: prints the files of the repo that a query of tags selects, one a line: each word a tag
 * or `!tag`, and words joined by `+` the files of any of them (`parseTagQuery`), so nothing needs quotes. A name that
 * is no tag is a warning, and selects nothing. With `json`, the list as JSON.
 */
export async function repoFilesAction(words: string[], opts: RepoOptions, { logger }: Context): Promise<void> {
  const root = getRepoRootDirpath()
  const index = await orExit(() => loadRepoIndex(root), logger)
  if (!index) {
    return
  }
  const { query, problems } = parseTagQuery(words, index.tags.names)
  for (const problem of [...(await loadRepoGlobs(root)).problems.map(({ message }) => message), ...problems]) {
    logger.warn(problem)
  }
  const files = filesTagged(index, ...query)
  console.log(opts.json ? JSON.stringify(files, null, 2) : files.join('\n'))
}

/** What a step gives, or undefined after it has printed why it failed, with exit code 1 (no repo.config.ts). */
async function orExit<T>(step: () => Promise<T>, logger: Context['logger']): Promise<T | undefined> {
  try {
    return await step()
  } catch (error) {
    logger.error(colors.red((error as Error).message))
    process.exitCode = 1
    return undefined
  }
}

/** What repo.config.ts declares, and what devkit provides. */
function declared({ root, config, tags, placeholders, programs }: RepoReport, isListed: boolean): string[] {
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
  const tagRows = (isProvided: boolean) => {
    const of = tags.filter((tag) => tag.isProvided === isProvided)
    return isListed
      ? of.flatMap((tag) => [
          `  ${tag.name}: ${count(tag.files.length, 'file')}, ${tag.definition}`,
          ...tag.files.map((file) => `    ${file}`),
        ])
      : columns(
          of.map((tag) => [tag.name, String(tag.files.length), tag.what ?? '', tag.definition]),
          { right: [1] }
        )
  }
  const { tools } = config
  return [
    `repo.config.ts of ${root}`,
    '',
    `Tags: what each file is, and the number of files of the repo that have it${isListed ? '' : ' (--files lists them)'}`,
    ...tagRows(false),
    'Tags that devkit provides',
    ...tagRows(true),
    'Placeholders of a glob',
    ...columns(Object.entries(placeholders).map(([name, dirs]) => [`<${name}>`, count(dirs.length, 'folder')])),
    'Tools: the query of their files, and the tags of their config',
    ...columns([
      ...(['eslint', 'prettier', 'knip'] as const).map((name) => [
        name,
        formatTagQuery(tools[name].files),
        tools[name].configuredBy.join(' '),
      ]),
      ['typescript', `projects ${tools.typescript.projects.join(' ')}`, tools.typescript.configuredBy.join(' ')],
      ['vitest', formatTagQuery(tools.vitest.tests), tools.vitest.configuredBy.join(' ')],
      ['coverage', formatTagQuery(tools.vitest.coverage), ''],
    ]),
    'Programs that devkit starts, and how: as repo.config.ts declares it, or the built-in way',
    ...columns(
      programs.map(({ name, program, isDeclared }) => [
        name,
        startedBy(name, program),
        isDeclared ? 'declared' : 'built-in',
      ])
    ),
    'devkit, where it differs from its built-in settings',
    ...(settings.length ? columns(settings) : ['  nothing: every setting is the built-in one']),
  ]
}

/** How a program is started, in words: its launcher, what it names, and the arguments given before those of a run. */
function startedBy(name: string, program: RepoProgram): string {
  const args = program.args?.length ? ` ${program.args.join(' ')}` : ''
  switch (program.run) {
    case 'program': {
      return `program ${program.command ?? name}${args}`
    }
    case 'bin': {
      return `bin ${name} of ${program.package ?? name}${args}`
    }
    case 'package': {
      return `bin ${name} of ${program.package ?? name}, fetched${args}`
    }
    case 'ts': {
      return `ts ${program.file}${args}`
    }
  }
}

/** What follows from what repo.config.ts declares. */
function derived({ untagged, workspaces, testReads }: RepoReport): string[] {
  return [
    `Files that git holds and no tag takes: ${untagged.length}`,
    ...untagged.map((file) => `  ${file}`),
    `Workspaces: ${workspaces.length}`,
    ...columns(workspaces.map(({ path, name, kind }) => [path, kind ?? 'no kind', name])),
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
    tags: report.tags.map((tag) => {
      return { ...tag, files: tag.files.length }
    }),
    tools: Object.fromEntries(
      Object.entries(report.tools).map(([name, tool]) => [
        name,
        { query: tool.query, globs: tool.globs, files: tool.files.length, config: tool.config.length },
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
 * `right` aligned to the right, and no space after the last. No row, no line.
 */
function columns(rows: string[][], { indent = '  ', right = [] as number[] } = {}): string[] {
  if (!rows.length) {
    return []
  }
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
        .trimEnd()
  )
}
