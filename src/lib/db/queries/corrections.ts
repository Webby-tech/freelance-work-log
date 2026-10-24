import { desc, inArray } from 'drizzle-orm'
import { db } from '../index'
import { workEntryCorrections } from '../schema'

// What the browser needs to show a correction note on an entry
export interface CorrectionView {
  id: string
  correctedAt: string   // ISO timestamp
  summary: string
  reason: string
}

// Corrections grouped by work entry id. Entries that were never corrected are absent.
export async function getCorrectionsByEntry(entryIds: string[]): Promise<Record<string, CorrectionView[]>> {
  if (entryIds.length === 0) return {}
  const rows = await db
    .select()
    .from(workEntryCorrections)
    .where(inArray(workEntryCorrections.workEntryId, entryIds))
    .orderBy(desc(workEntryCorrections.correctedAt))
  const out: Record<string, CorrectionView[]> = {}
  for (const r of rows) {
    (out[r.workEntryId] ??= []).push({
      id: r.id,
      correctedAt: r.correctedAt.toISOString(),
      summary: r.summary,
      reason: r.reason,
    })
  }
  return out
}
