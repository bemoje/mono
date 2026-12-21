import repo from '../../../repo.config.ts'
import type { RepoReport } from './internal/RepoReport'
import type { ReportedTests } from './internal/ReportedTests'
import { formatTagQuery } from '@bemoje/tags/formatTagQuery'
import { renderColumns } from './renderColumns'

/** Whether the files are listed, or only counted. */
type ListOptions = { readonly isListed: boolean }

/**
 * The text of a report of the repo (`createRepoReport`): what repo.config.ts declares, what follows from it, and the
 * files of each tool. The files are counted, or listed with `isListed`.
 */
export function renderRepoReport(report: RepoReport, options: ListOptions): string {
  return [...declared(report, options), '', ...derived(report), '', ...ofTools(report, options)].join('\n')
}

/** What repo.config.ts declares, and what devkit provides. */
function declared({ root, tags, placeholders }: RepoReport, { isListed }: ListOptions): string[] {
  const tagRows = (isProvided: boolean) => {
    const of = tags.filter((tag) => {
      return tag.isProvided === isProvided
    })
    return isListed
      ? of.flatMap((tag) => {
          return [
            `  ${tag.name}: ${count(tag.files.length, 'file')}, ${tag.definition}`,
            ...tag.files.map((file) => {
              return `    ${file}`
            }),
          ]
        })
      : renderColumns(
          of.map((tag) => {
            return [tag.name, String(tag.files.length), tag.what ?? '', tag.definition]
          }),
          { right: [1] }
        )
  }
  const { tools } = repo
  return [
    `repo.config.ts of ${root}`,
    '',
    `Tags: what each file is, and the number of files of the repo that have it${isListed ? '' : ' (--files lists them)'}`,
    ...tagRows(false),
    'Tags that devkit provides',
    ...tagRows(true),
    'Placeholders of a glob',
    ...renderColumns(
      Object.entries(placeholders).map(([name, dirs]) => {
        return [`<${name}>`, count(dirs.length, 'folder')]
      })
    ),
    'Tools: the query of their files, and for vitest the tags of its config',
    ...renderColumns([
      ['eslint', formatTagQuery(tools.eslint.files), ''],
      ['prettier', formatTagQuery(tools.prettier.files), ''],
      ['typescript', `projects ${tools.typescript.projects.join(' ')}`, ''],
      ['vitest', formatTagQuery(tools.vitest.tests), tools.vitest.configuredBy.join(' ')],
      ['coverage', formatTagQuery(tools.vitest.coverage), ''],
    ]),
  ]
}

/** What follows from what repo.config.ts declares. */
function derived({ untagged, workspaces, testReads }: RepoReport): string[] {
  return [
    `Files that git holds and no tag takes: ${untagged.length}`,
    ...untagged.map((file) => {
      return `  ${file}`
    }),
    `Workspaces: ${workspaces.length}`,
    ...renderColumns(
      workspaces.map(({ path, name, kind }) => {
        return [path, kind ?? 'no kind', name]
      })
    ),
    `Tests that say what they read without importing it: ${Object.keys(testReads).length}`,
  ]
}

/** The files of each tool and those that decide the result of the tests: their numbers, or the lists. */
function ofTools({ tools }: RepoReport, { isListed }: ListOptions): string[] {
  if (!isListed) {
    return [
      'Files of each tool (--files lists them)',
      ...renderColumns(
        [
          ['tool', 'files', 'decided by'],
          ...Object.entries(tools).map(([name, tool]) => {
            return [name, String(tool.files.length), 'config' in tool ? String(tool.config.length) : '']
          }),
        ],
        { right: [1, 2] }
      ),
    ]
  }
  return [
    'Files of each tool',
    ...Object.entries(tools).flatMap(([name, tool]) => {
      return [
        `${name}: ${count(tool.files.length, 'file')}, from ${tool.globs.files.join(' ')}`,
        ...tool.files.map((file) => {
          return `  ${file}`
        }),
        ...('config' in tool ? decidingFiles(name, tool) : []),
      ]
    }),
  ]
}

/** The files that decide the result of a tool: their number and the list. */
function decidingFiles(name: string, { globs, config }: ReportedTests): string[] {
  return [
    `${name}: ${count(config.length, 'file')} ${config.length === 1 ? 'decides' : 'decide'} its result, from ${globs.config.join(' ')}`,
    ...config.map((file) => {
      return `  ${file}`
    }),
  ]
}

/** `1 line`, `2 lines`. */
function count(n: number, noun: string): string {
  return `${n} ${noun}${n === 1 ? '' : 's'}`
}
