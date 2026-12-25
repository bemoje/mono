import repo from '../../../../../repo.config.ts'

// The conditions of `exports` and the main fields of package.json, by whom the imports are resolved for
const RESOLVE_FOR = {
  node: {
    conditionNames: ['import', 'require', 'node', 'default', 'types'],
    mainFields: ['module', 'main', 'types', 'typings'],
  },
  browser: {
    conditionNames: ['browser', 'import', 'default'],
    mainFields: ['browser', 'module', 'main'],
    aliasFields: ['browser'],
  },
}

/**
 * The `enhancedResolveOptions` that dependency-cruiser resolves the imports of the repo with: the extensions of its
 * TypeScript and JavaScript files and of JSON, the `exports` of package.json, and the conditions and main fields of
 * node, or of a browser bundler (with the aliases of the browser field).
 */
export function enhancedResolveOptionsFor(resolveFor: 'node' | 'browser') {
  return {
    extensions: [...repo.extnames.ts, ...repo.extnames.js, 'json'].map((extname) => {
      return `.${extname}`
    }),
    ...RESOLVE_FOR[resolveFor],
    exportsFields: ['exports'],
  }
}
