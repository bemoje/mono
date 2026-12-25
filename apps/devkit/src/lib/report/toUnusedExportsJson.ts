import type { ExportFile } from '@bemoje/monorepo/ExportFile'
import type { UnusedExports } from '@bemoje/monorepo/UnusedExports'
import type { WorkspaceKind } from '@bemoje/monorepo/WorkspaceKind'

/** What nothing uses of one workspace (`getUnusedExports`) as plain data, the workspace by its name, path and kind. */
export function toUnusedExportsJson({ workspace, exportCount, unused, deadFiles }: UnusedExports): {
  workspace: string
  path: string
  kind: WorkspaceKind | undefined
  published: boolean
  exportCount: number
  imported_by_nothing: ExportFile[]
  dead_files: string[]
} {
  return {
    workspace: workspace.name,
    path: workspace.path,
    kind: workspace.kind,
    published: !workspace.isPrivate,
    exportCount,
    imported_by_nothing: unused,
    dead_files: deadFiles,
  }
}
