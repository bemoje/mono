/** A duration as a run says it: `500 ms` under a second, `1.5 s` and `30 s` from one on. */
export default function formatDuration(ms: number): string {
  return ms < 1000 ? `${ms} ms` : `${Number((ms / 1000).toFixed(1))} s`
}
