import upath from 'upath'

/**
 * The file that `tsBuildInfoFile` names for each project (tsconfig files from the root), as TypeScript reads it, with
 * what the project extends: the cache of tsc, which is the same for vue-tsc. A project that names none has none.
 */
export async function findBuildInfoFiles(root: string, projects: readonly string[]): Promise<string[]> {
  // Loaded here: it is slow to load, and only a forced run asks
  const typescript = (await import('typescript')).default
  return projects.flatMap((project) => {
    const filepath = upath.join(root, project)
    const { config } = typescript.readConfigFile(filepath, typescript.sys.readFile)
    // No `include`: what the project takes in is not looked for
    const { options } = typescript.parseJsonConfigFileContent(
      { ...(config as object), include: [] },
      typescript.sys,
      upath.dirname(filepath),
      undefined,
      filepath
    )
    return options.tsBuildInfoFile ? [options.tsBuildInfoFile] : []
  })
}
