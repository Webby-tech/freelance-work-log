// Mileage travel items: a leg of a journey claimed at a per-mile rate (e.g. a client
// paying 45p/mile to the station). The amount is derived from miles × rate, and no
// receipt is needed — a mileage claim has nothing to attach.
import { roundMoney } from './reimbursement'

export interface MileageLike {
  miles?: string | number | null
  ratePerMile?: string | number | null
}

export const isMileageItem = (i: MileageLike) =>
  i.miles !== null && i.miles !== undefined && i.miles !== ''

export function mileageItemAmount(miles: string | number | null | undefined, rate: string | number | null | undefined): number {
  const m = Number(miles), r = Number(rate)
  if (!Number.isFinite(m) || !Number.isFinite(r) || m <= 0 || r <= 0) return 0
  return roundMoney(m * r)
}

// How a reimbursed item reads on an invoice. Mileage says why there's no receipt for it.
export function invoiceItemLabel(i: { description: string } & MileageLike): string {
  return isMileageItem(i)
    ? `${i.description} — mileage, ${describeMileage(i.miles, i.ratePerMile)} (no receipt required)`
    : i.description
}

// "10 mi @ 45p/mi"  (pence shown to 1dp only when needed, e.g. 42.5p)
export function describeMileage(miles: string | number | null | undefined, rate: string | number | null | undefined): string {
  const pence = roundMoney(Number(rate) * 100)
  return `${Number(miles)} mi @ ${Number.isInteger(pence) ? pence : pence.toFixed(1)}p/mi`
}
