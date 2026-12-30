/**
 * The table `site_runs`: the servers of the site, a row a port, written by `yarn work serve` and removed as it ends
 * (../server/recordSiteRunUntilExit.ts). One that was killed leaves its row, so a row alone does not say it runs.
 */
import { databaseExists } from './database'
import { withDatabase } from './database'

export type SiteRun = {
  readonly port: number
  /** The process of the server. */
  readonly pid: number
}

/** Saves a server's row, over the one an earlier server of its port left. */
export function saveSiteRun(mainCheckout: string, { port, pid }: SiteRun): void {
  withDatabase(mainCheckout, (db) => {
    db.prepare('INSERT OR REPLACE INTO site_runs (port, pid) VALUES (?, ?)').run(port, pid)
  })
}

/** Deletes a server's row; one a later server of its port wrote stays. */
export function deleteSiteRun(mainCheckout: string, { port, pid }: SiteRun): void {
  withDatabase(mainCheckout, (db) => {
    db.prepare('DELETE FROM site_runs WHERE port = ? AND pid = ?').run(port, pid)
  })
}

/** Every row; none when there is no database. */
export function readSiteRuns(mainCheckout: string): SiteRun[] {
  if (!databaseExists(mainCheckout)) {
    return []
  }
  return withDatabase(mainCheckout, (db) => {
    return db
      .prepare('SELECT port, pid FROM site_runs')
      .all()
      .map((row) => {
        return { port: Number(row.port), pid: Number(row.pid) }
      })
  })
}
