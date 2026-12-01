import type { Workspace } from '@mono/monorepo/Workspace'

/**
 * The name a workspace is published under on npm: its own name, with the scope and the name that the `publishConfig`
 * of its package.json gives in their place. '@mono/string' with the scope '@bemoje' is '@bemoje/string', and 'devkit'
 * with that scope is '@bemoje/devkit'.
 */
export function publishedNameOf({ name, packageJson }: Workspace): string {
  const isScoped = name.includes('/')
  return [
    packageJson.publishConfig?.scope ?? (isScoped ? name.split('/')[0] : undefined),
    packageJson.publishConfig?.name ?? (isScoped ? name.split('/').slice(1).join('/') : name),
  ]
    .filter(Boolean)
    .join('/')
}
