import type { ReportContent } from './ReportContent'
import type { RunContext } from '@bemoje/cli/RunContext'
import { IMPORTED_FILES_BY_DEFAULT } from './IMPORTED_FILES_BY_DEFAULT'
import { checkPlatforms } from '../platform/checkPlatforms'
import { createPkgDepsReport } from './createPkgDepsReport'
import { describeAgeGate } from '../dependencies/describeAgeGate'
import { findTodoTests } from '../test/findTodoTests'
import { getChangedFilesSinceLastCommit } from '../test/getChangedFilesSinceLastCommit'
import { getDependencyRanges } from '../dependencies/getDependencyRanges'
import { getLinesOfCode } from './getLinesOfCode'
import { getLintTimesReport } from './getLintTimesReport'
import { getMostImportedFiles } from './getMostImportedFiles'
import { getOutdatedDependencies } from '../dependencies/getOutdatedDependencies'
import { getPlaygroundFileAges } from './getPlaygroundFileAges'
import { getRepoChangesetStatus } from '../changeset/getRepoChangesetStatus'
import { getReportedBuilds } from './getReportedBuilds'
import { getReportedChanges } from './getReportedChanges'
import { getReportedLibExports } from './getReportedLibExports'
import { getReportedNodeDeps } from './getReportedNodeDeps'
import { getReportedNpmVersions } from './getReportedNpmVersions'
import { getReportedTags } from './getReportedTags'
import { getReportedTools } from './getReportedTools'
import { getReportedWorkspaces } from './getReportedWorkspaces'
import { getUnusedExports } from '../../repo/exports/getUnusedExports'
import { testFilesOfRepo } from '../test/testFilesOfRepo'
import { toChangesetStatusContent } from './toChangesetStatusContent'
import { toPlatformCheckRows } from './toPlatformCheckRows'
import { toToolRows } from './toToolRows'

type Make = (logger: RunContext['logger']) => Promise<ReportContent>

// By the name of each stored and slow report
const MAKE: Readonly<Record<string, Make>> = {
  'tags': makeTags,
  'tools': async () => {
    return { rows: toToolRows(await getReportedTools()) }
  },
  'workspaces': async () => {
    return {
      rows: getReportedWorkspaces().map((workspace) => {
        return { ...workspace }
      }),
    }
  },
  'imported-files': async () => {
    return { rows: await getMostImportedFiles(IMPORTED_FILES_BY_DEFAULT) }
  },
  'pkg-deps': makePkgDeps,
  'node-deps': makeNodeDeps,
  'count-lines': async () => {
    return {
      rows: Object.entries(await getLinesOfCode()).map(([category, counts]) => {
        return { category, ...counts }
      }),
    }
  },
  'unused-exports': makeUnusedExports,
  'lib-exports': async () => {
    return {
      rows: Object.entries(getReportedLibExports()).flatMap(([lib, exports]) => {
        return exports.map((one) => {
          return { lib, ...one }
        })
      }),
    }
  },
  'packages': async () => {
    return {
      rows: getDependencyRanges().map(({ name, range, workspace, field }) => {
        return { name, range, workspace, field }
      }),
    }
  },
  'builds': async () => {
    return { rows: getReportedBuilds() }
  },
  'playground-file-ages': async () => {
    return {
      rows: (await getPlaygroundFileAges()).map((age) => {
        return { ...age }
      }),
    }
  },
  'changed': makeChanged,
  'changeset-status': async () => {
    return toChangesetStatusContent(getRepoChangesetStatus())
  },
  'dead-files': async () => {
    return {
      rows: (await getUnusedExports()).flatMap(({ workspace, deadFiles }) => {
        return deadFiles.map((file) => {
          return { workspace: workspace.name, file }
        })
      }),
    }
  },
  'platform-check': async () => {
    return { rows: toPlatformCheckRows(await checkPlatforms()) }
  },
  'todo-tests': async () => {
    return { rows: await findTodoTests(await testFilesOfRepo()) }
  },
  'lint-times': makeLintTimes,
  'outdated': makeOutdated,
  'npm': makeNpm,
}

/**
 * What a stored or slow report says of the repo as it is now.
 *
 * @throws If the name is of neither, or what it reads cannot be read.
 */
export async function makeReport(name: string, logger: RunContext['logger']): Promise<ReportContent> {
  if (!Object.hasOwn(MAKE, name)) {
    throw new Error(`${name} is no report that is stored.`)
  }
  return await MAKE[name](logger)
}

async function makeTags(): Promise<ReportContent> {
  const { tags } = await getReportedTags()
  return {
    rows: tags.map(({ name, files, globs, what, isProvided }) => {
      return { name, files, globs: globs.join(' '), what, isProvided }
    }),
  }
}

async function makePkgDeps(): Promise<ReportContent> {
  return {
    rows: Object.entries(await createPkgDepsReport()).flatMap(
      ([workspace, { internal, external, node, dependents }]) => {
        const related = { internal, external, node, dependent: dependents }
        return Object.entries(related).flatMap(([relation, names]) => {
          return names.map((name) => {
            return { workspace, relation, name }
          })
        })
      }
    ),
  }
}

async function makeNodeDeps(): Promise<ReportContent> {
  return {
    rows: Object.entries(await getReportedNodeDeps()).flatMap(([workspace, builtins]) => {
      return (builtins.length ? builtins : [null]).map((builtin) => {
        return { workspace, builtin }
      })
    }),
  }
}

async function makeUnusedExports(): Promise<ReportContent> {
  const looked = await getUnusedExports()
  const rows = looked.flatMap(({ workspace, unused }) => {
    return unused.map(({ name, kind, file }) => {
      return { workspace: workspace.name, published: !workspace.isPrivate, name, kind, file }
    })
  })
  const exportCount = looked.reduce((sum, one) => {
    return sum + one.exportCount
  }, 0)
  return { rows, note: `${rows.length} of ${exportCount} exports are imported by nothing.` }
}

async function makeChanged(logger: RunContext['logger']): Promise<ReportContent> {
  const { files, tests } = await getReportedChanges(await getChangedFilesSinceLastCommit(), logger)
  const rowsOf = (what: string, paths: readonly string[]) => {
    return paths.map((file) => {
      return { what, file }
    })
  }
  return { rows: [...rowsOf('changed', files), ...rowsOf('test', tests)] }
}

async function makeLintTimes(): Promise<ReportContent> {
  const { files, parseMs, rulesMs, rules } = await getLintTimesReport()
  return {
    rows: rules.map((rule) => {
      return { ...rule }
    }),
    note: `${files} files linted: ${parseMs} ms of parsing, ${rulesMs} ms of rules.`,
  }
}

async function makeOutdated(): Promise<ReportContent> {
  const { ageGateMinutes, dependencies } = await getOutdatedDependencies()
  return {
    rows: dependencies.map((dependency) => {
      const { installed = null, highestAllowed = null, held = null } = dependency
      return { ...dependency, installed, highestAllowed, held }
    }),
    note: describeAgeGate(ageGateMinutes),
  }
}

async function makeNpm(): Promise<ReportContent> {
  const { rows, failures } = await getReportedNpmVersions()
  if (failures.length) {
    throw new Error(failures.join('\n'))
  }
  return {
    rows: rows.map(({ name, version, npm = null, status }) => {
      return { name, version, npm, status }
    }),
  }
}
