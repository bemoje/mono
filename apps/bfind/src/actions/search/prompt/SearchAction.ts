/** What can be done with the files selected in the prompt of the search. */
export const SEARCH_ACTIONS = ['copyPaths', 'copyCommand', 'print', 'openInEditor', 'openWithDefaultApp'] as const

export type SearchAction = (typeof SEARCH_ACTIONS)[number]
