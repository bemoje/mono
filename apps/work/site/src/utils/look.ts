/** How a row, a pill or a mark is drawn: the tokens of the stylesheet. */

/** What a pill or a mark is coloured by. */
export type Tone = 'attn' | 'run' | 'quiet' | 'done' | 'doubt' | 'err' | 'idle'

/** A mark before a pill or a name: a dot for what is at work or settled, a ring for what waits or is not begun. */
export type Mark = 'dot' | 'ring'
