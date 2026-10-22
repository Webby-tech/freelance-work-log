'use client'
import dynamic from 'next/dynamic'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Download } from 'lucide-react'
import type { Invoice, Client, Agent, WorkEntry, UserSettings } from '@/lib/db/schema'
import type { EntryReimbursement } from '@/lib/reimbursement'
import type { ReceiptView } from '@/lib/db/queries/receipts'

// Single dynamic import — all react-pdf code loads together, eliminating the
// race condition where PDFDownloadLink resolves before the document component.
const PDFDownloadWrapper = dynamic(
  () => import('@/components/invoice/PDFDownloadWrapper').then(m => m.PDFDownloadWrapper),
  { ssr: false, loading: () => <Button variant="outline" size="sm" disabled><Download className="h-4 w-4 mr-1" />Preparing…</Button> }
)

interface Props {
  invoice: Invoice & { client: Client | null; agent: Agent | null }
  settings: UserSettings
  entries: WorkEntry[]
  reimbursement?: Record<string, EntryReimbursement>
  receiptsToMerge?: ReceiptView[]
}

export function InvoicePDFButton({ invoice, settings, entries, reimbursement, receiptsToMerge }: Props) {
  const [ready, setReady] = useState(false)
  const receiptCount = receiptsToMerge?.length ?? 0

  if (!ready) {
    // This first button only loads the PDF code; show the receipt count here too so it's
    // visible before any click, not just on the button that appears after it.
    return (
      <Button variant="outline" size="sm" onClick={() => setReady(true)}>
        <Download className="h-4 w-4 mr-1" /> Download PDF{receiptCount > 0 ? ` (${receiptCount} receipt${receiptCount === 1 ? '' : 's'})` : ''}
      </Button>
    )
  }

  return <PDFDownloadWrapper invoice={invoice} settings={settings} entries={entries} reimbursement={reimbursement} receiptsToMerge={receiptsToMerge} />
}
