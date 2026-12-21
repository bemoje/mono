import type { RepoReport } from './internal/RepoReport'
import type { ReportedFiles } from './internal/ReportedFiles'
import type { ReportedTag } from './internal/ReportedTag'

/** A report of the repo (`createRepoReport`) with the number of files in place of each list of files. */
export function countRepoReportFiles(report: RepoReport): Omit<RepoReport, 'tags' | 'tools'> & {
  tags: (Omit<ReportedTag, 'files'> & { files: number })[]
  tools: Record<string, Pick<ReportedFiles, 'query' | 'globs'> & { files: number; config?: number }>
} {
  return {
    ...report,
    tags: report.tags.map((tag) => {
      return { ...tag, files: tag.files.length }
    }),
    tools: Object.fromEntries(
      Object.entries(report.tools).map(([name, tool]) => {
        return [
          name,
          {
            query: tool.query,
            globs: tool.globs,
            files: tool.files.length,
            ...('config' in tool && { config: tool.config.length }),
          },
        ]
      })
    ),
  }
}
