import type { ExportFile } from './types/ExportFile'
import type { UnusedExports } from './types/UnusedExports'
import type { WorkspaceKind } from './types/WorkspaceKind'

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
