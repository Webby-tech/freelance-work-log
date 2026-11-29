'use server'
import { revalidatePath } from 'next/cache'
import { createEntry, updateEntry, deleteEntry } from '@/lib/db/queries/entries'
import { replaceTravelExpenseItems } from '@/lib/db/queries/travel-expenses'
import { parseCap } from '@/lib/reimbursement'
import { isMileageItem, mileageItemAmount } from '@/lib/mileage-items'
import type { NewWorkEntry, WorkEntry } from '@/lib/db/schema'

// `id` is set for items that already exist, so saving keeps their receipts attached.
// `miles`/`ratePerMile` are set only for mileage items, whose amount is miles × rate.
export type TravelItem = {
  id?: string; description: string; amount: string; reimbursed?: boolean
  miles?: string | null; ratePerMile?: string | null
}

// The server is the authority on a mileage item's amount: recompute it from miles × rate.
function normaliseItems(items: TravelItem[]): TravelItem[] {
  return items.map(i => isMileageItem(i)
    ? { ...i, miles: String(Number(i.miles)), ratePerMile: String(Number(i.ratePerMile)), amount: mileageItemAmount(i.miles, i.ratePerMile).toFixed(2) }
    : { ...i, miles: null, ratePerMile: null })
}

// Empty / invalid / negative cap → null (no cap). Otherwise stored as a 2dp string.
function normaliseCap(cap: string | null | undefined): string | null {
  const n = parseCap(cap)
  return n === null ? null : n.toFixed(2)
}

export async function createEntryAction(
  values: Omit<NewWorkEntry, 'id' | 'createdAt' | 'updatedAt'>,
  rawItems: TravelItem[] = []
) {
  const travelItems = normaliseItems(rawItems)
  const total  = travelItems.reduce((s, i) => s + Number(i.amount), 0)
  const entry  = await createEntry({
    ...values,
    travelExpenses: String(total),
    travelReimbursementCap: normaliseCap(values.travelReimbursementCap),
  })
  if (travelItems.length > 0) {
    await replaceTravelExpenseItems(entry.id, travelItems)
  }
  revalidatePath('/log')
  revalidatePath('/reports')
  revalidatePath('/')
  return entry
}

export async function updateEntryAction(
  id: string,
  values: Partial<WorkEntry>,
  rawItems: TravelItem[] = []
) {
  const travelItems = normaliseItems(rawItems)
  const total = travelItems.reduce((s, i) => s + Number(i.amount), 0)
  const entry = await updateEntry(id, {
    ...values,
    travelExpenses: String(total),
    ...('travelReimbursementCap' in values
      ? { travelReimbursementCap: normaliseCap(values.travelReimbursementCap) }
      : {}),
  })
  await replaceTravelExpenseItems(id, travelItems)
  revalidatePath('/log')
  revalidatePath('/reports')
  revalidatePath('/')
  return entry
}

// Deletes the entry and any receipts attached to its travel items (files included).
export async function deleteEntryAction(
  id: string
): Promise<{ ok: true; deletedReceipts: number } | { ok: false; error: string }> {
  try {
    const deletedReceipts = await deleteEntry(id)
    revalidatePath('/log')
    revalidatePath('/reports')
    revalidatePath('/receipts')
    revalidatePath('/')
    return { ok: true, deletedReceipts }
  } catch (e) {
    return { ok: false, error: (e as Error).message }
  }
}
