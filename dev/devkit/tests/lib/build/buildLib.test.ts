import type { BuildContext } from '../../../src/lib/build/BuildContext'
import type { BuildOutcome } from '../../../src/lib/build/BuildOutcome'
import { Workspace } from '../../../src/repo/workspaces/Workspace'
import { beforeEach } from 'vitest'
import { buildLib } from '../../../src/lib/build/buildLib'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { findStrayLibImports } from '../../../src/lib/build/findStrayLibImports'
import fs from 'fs-extra'
import { it } from 'vitest'
import { runNpmBin } from '@bemoje/run/runNpmBin'
import { vi } from 'vitest'

vi.mock('fs-extra', () => {
  return {
    default: {
      outputFile: vi.fn(),
      outputJson: vi.fn(),
      readFile: vi.fn(() => {
        return '# text'
      }),
      readFileSync: vi.fn(),
      realpathSync: vi.fn(),
    },
  }
})
vi.mock('glob', () => {
  return {
    globSync: () => {
      return []
    },
  }
})
vi.mock('@bemoje/run/runNpmBin', () => {
  return {
    runNpmBin: vi.fn(() => {
      return { failed: false }
    }),
  }
})
vi.mock('../../../src/lib/build/findWorkspaceDependencyCycle')
vi.mock('../../../src/lib/build/findStrayLibImports', () => {
  return {
    findStrayLibImports: vi.fn(() => {
      return []
    }),
  }
})
vi.mock('../../../src/repo/files/resolveWritable', () => {
  return {
    resolveWritable: (_dirpath: string, path: string) => {
      return path
    },
  }
})
vi.mock('../../../src/lib/build/createBuildRecord')
vi.mock('../../../src/lib/build/skipUnneededBuild')
vi.mock('../../../src/lib/build/clearForBuild', () => {
  return {
    clearForBuild: () => {
      return {}
    },
  }
})
vi.mock('../../../src/lib/build/withBuildTsconfig', () => {
  return {
    withBuildTsconfig: (_dir: string, _options: object, run: (tsconfig: string) => unknown) => {
      return run('tsconfig.json')
    },
  }
})
vi.mock('../../../src/lib/build/writeExamplesIntoDeclarations', () => {
  return {
    writeExamplesIntoDeclarations: () => {
      return []
    },
  }
})
vi.mock('../../../src/repo/graph/getImportedPackageNames')
vi.mock('../../../src/lib/build/createLibPublishedPackageJson', () => {
  return {
    createLibPublishedPackageJson: () => {
      return { packageJson: {}, unlisted: [] }
    },
  }
})
// The last step the test goes to: the files are read before it
vi.mock('../../../src/lib/build/getHeavyLibImports', () => {
  return {
    getHeavyLibImports: () => {
      return ['stop here']
    },
  }
})

const workspace = (name: string, path: string, packageJson: object = { private: true }) => {
  return new Workspace({ path, root: '/nowhere', packageJson: { name, ...packageJson } })
}
// Nothing of it is read before the build of a private workspace is skipped
const context = { force: true, rootPackageJson: {} } as BuildContext
const log = { log: vi.fn(), error: vi.fn(), line: vi.fn() }

describe('the build of a private workspace', () => {
  it('should be skipped for a lib like for an app', async () => {
    expect(await buildLib(workspace('@fix/new', 'libs/new'), context, log)).toEqual({
      status: 'skipped',
      reason: 'private',
    })
  })
})

describe('the files that the build of a lib reads', () => {
  const links = new Map<string, string>()
  const build = async (exports?: Record<string, string>) => {
    return await buildLib(workspace('@fix/a', 'libs/a', { exports }), context, log)
  }

  beforeEach(() => {
    vi.clearAllMocks()
    links.clear()
    vi.mocked(fs.realpathSync).mockImplementation(((path: string) => {
      return links.get(path) ?? path
    }) as never)
  })

  it('should fail the build for a README that is a link out of the directory of the lib', async () => {
    links.set('/nowhere/libs/a/README.md', '/nowhere/secret.md')
    expect(await build()).toEqual({ status: 'failed' })
    expect(fs.readFile).not.toHaveBeenCalled()
    expect(log.error).toHaveBeenCalledWith(expect.stringContaining('libs/a/README.md leads to /nowhere/secret.md'))
  })

  it('should read a README by the file its link points to, when that is inside the directory', async () => {
    links.set('/nowhere/libs/a/README.md', '/nowhere/libs/a/docs/real.md')
    await build()
    expect(fs.readFile).toHaveBeenCalledWith('/nowhere/libs/a/docs/real.md', 'utf8')
  })

  it('should fail before tsup for an entry that is outside the directory of the lib, or a link out of it', async () => {
    expect(await build({ './x': './../b/src/x.ts' })).toEqual({ status: 'failed' })
    links.set('/nowhere/libs/a/src/index.ts', '/nowhere/secret.ts')
    expect(await build()).toEqual({ status: 'failed' })
    expect(runNpmBin).not.toHaveBeenCalled()
  })

  it('should fail before tsup for an import that leads out of the directory of the lib', async () => {
    vi.mocked(findStrayLibImports).mockReturnValueOnce(['x imports y'])
    expect(await build()).toEqual({ status: 'failed' })
    expect(log.error).toHaveBeenCalledWith(expect.stringContaining('x imports y'))
    expect(runNpmBin).not.toHaveBeenCalled()
  })

  it('should give how the build ended', () => {
    expectTypeOf(buildLib).returns.resolves.toEqualTypeOf<BuildOutcome>()
  })
})
