/** What a pill or a mark is coloured by: a token of the stylesheet. */
export type Tone = 'attn' | 'run' | 'quiet' | 'done' | 'doubt' | 'err' | 'idle'

/** A mark before a pill or a name: a dot for what is running or settled, a ring for what waits or is not begun. */
export type Mark = 'dot' | 'ring'
