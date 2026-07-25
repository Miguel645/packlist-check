'use client'

import { useState } from 'react'
import { saveMapping } from '@/lib/referenceMappings/referenceMappingsRepo'
import type { ReferenceMapping } from '@/lib/referenceMappings/types'
import type { ImportedRow } from '@/lib/import/types'
import { formatNumber, formatPrice } from '@/lib/format/pt'

interface ReferenceMatchRowProps {
  row: ImportedRow
  supplierName: string
  /** undefined = ainda não verificado; null = verificado e desconhecido; objeto = correspondência encontrada. */
  match: ReferenceMapping | null | undefined
  onSaved: (mapping: ReferenceMapping) => void
}

export default function ReferenceMatchRow({ row, supplierName, match, onSaved }: ReferenceMatchRowProps) {
  const [internalRefInput, setInternalRefInput] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)

  async function handleSave() {
    const internalReference = internalRefInput.trim()
    if (!internalReference) return

    setIsSaving(true)
    setSaveError(null)
    try {
      const mapping: ReferenceMapping = {
        internalReference,
        supplierName,
        supplierReference: row.reference,
        productName: row.description || null,
      }
      await saveMapping(mapping)
      onSaved(mapping)
    } catch {
      setSaveError('Não foi possível guardar. Tente novamente.')
    } finally {
      setIsSaving(false)
    }
  }

  const rowBg = match === null ? 'bg-amber-50' : ''

  return (
    <li className={`flex items-center justify-between gap-4 px-4 py-3 ${rowBg}`}>
      <div className="min-w-0">
        <p className="truncate font-medium text-slate-900">{row.reference || 'Sem referência'}</p>
        <p className="truncate text-sm text-slate-500">{row.description || 'Sem descrição'}</p>
        {match && <p className="mt-1 text-xs font-medium text-emerald-700">Ref. interna: {match.internalReference}</p>}
        {match === null && (
          <div className="mt-2 flex items-center gap-2">
            <input
              type="text"
              value={internalRefInput}
              onChange={(event) => setInternalRefInput(event.target.value)}
              onKeyDown={(event) => event.key === 'Enter' && handleSave()}
              placeholder="Referência interna"
              className="w-36 rounded border border-slate-300 px-2 py-1 text-sm focus:border-slate-500 focus:outline-none"
            />
            <button
              type="button"
              onClick={handleSave}
              disabled={isSaving || !internalRefInput.trim()}
              className="rounded bg-slate-800 px-3 py-1 text-sm text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSaving ? 'A guardar…' : 'Guardar'}
            </button>
            {saveError && <span className="text-xs text-red-600">{saveError}</span>}
          </div>
        )}
      </div>
      <div className="flex shrink-0 flex-col items-end text-sm">
        <span className="text-slate-700">Qtd: {formatNumber(row.quantity)}</span>
        <span className="text-slate-500">{formatPrice(row.price)}</span>
        {row.totalPrice != null && (
          <span className="text-xs text-slate-400">Total: {formatPrice(row.totalPrice)}</span>
        )}
      </div>
    </li>
  )
}
