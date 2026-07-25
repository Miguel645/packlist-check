'use client'

import { useState } from 'react'
import { parsePackingList } from '@/lib/csv/parsePackingList'
import { parsePdfInvoice } from '@/lib/pdf/parsePdfInvoice'
import type { ImportedRow } from '@/lib/import/types'
import { lookupMappings } from '@/lib/referenceMappings/referenceMappingsRepo'
import type { ReferenceMapping } from '@/lib/referenceMappings/types'
import { isSupabaseConfigured } from '@/lib/supabase/client'
import ReferenceMatchRow from './ReferenceMatchRow'

export default function CsvImportScreen() {
  const [fileName, setFileName] = useState<string | null>(null)
  const [rows, setRows] = useState<ImportedRow[] | null>(null)
  const [parseWarnings, setParseWarnings] = useState<string[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [supplierName, setSupplierName] = useState('')
  const [matches, setMatches] = useState<Map<string, ReferenceMapping | null> | null>(null)
  const [isMatching, setIsMatching] = useState(false)
  const [matchError, setMatchError] = useState<string | null>(null)

  async function handleFile(file: File) {
    setFileName(file.name)
    setIsLoading(true)
    setError(null)
    setRows(null)
    setParseWarnings([])
    setMatches(null)
    setMatchError(null)

    try {
      const parsed = file.name.toLowerCase().endsWith('.pdf')
        ? await parsePdfInvoice(file)
        : await parsePackingList(file)
      setRows(parsed.rows)
      setParseWarnings(parsed.warnings)
    } catch {
      setError('Não foi possível processar o ficheiro. Verifique se é um CSV ou PDF válido.')
    } finally {
      setIsLoading(false)
    }
  }

  function handleInputChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (file) handleFile(file)
  }

  async function handleCheckReferences() {
    if (!rows || !supplierName.trim()) return

    setIsMatching(true)
    setMatchError(null)
    try {
      const found = await lookupMappings(
        supplierName.trim(),
        rows.map((row) => row.reference)
      )
      const next = new Map<string, ReferenceMapping | null>()
      for (const row of rows) {
        next.set(row.reference, found.get(row.reference) ?? null)
      }
      setMatches(next)
    } catch {
      setMatchError('Não foi possível verificar as referências. Tente novamente.')
    } finally {
      setIsMatching(false)
    }
  }

  function handleMappingSaved(mapping: ReferenceMapping) {
    setMatches((prev) => {
      const next = new Map(prev)
      next.set(mapping.supplierReference, mapping)
      return next
    })
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col gap-6 px-4 py-10">
      <header>
        <h1 className="text-2xl font-semibold text-slate-900">Importar lista de encomenda</h1>
        <p className="mt-1 text-sm text-slate-500">
          Carregue o ficheiro CSV ou PDF enviado pelo fornecedor para extrair referência,
          descrição, quantidade e preço.
        </p>
      </header>

      <label className="flex cursor-pointer flex-col items-center gap-2 rounded-lg border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-10 text-center transition hover:border-slate-400 hover:bg-slate-100">
        <span className="text-sm font-medium text-slate-700">
          {fileName ?? 'Clique para escolher um ficheiro CSV ou PDF'}
        </span>
        <span className="text-xs text-slate-400">ou arraste o ficheiro para aqui</span>
        <input
          type="file"
          accept=".csv,.pdf,text/csv,application/pdf"
          className="hidden"
          onChange={handleInputChange}
        />
      </label>

      {isLoading && <p className="text-sm text-slate-500">A processar ficheiro…</p>}

      {error && (
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
          {error}
        </p>
      )}

      {rows && (
        <section className="flex flex-col gap-4">
          {parseWarnings.length > 0 && (
            <ul className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800">
              {parseWarnings.map((warning) => (
                <li key={warning}>{warning}</li>
              ))}
            </ul>
          )}

          <p className="text-sm text-slate-500">
            {rows.length} {rows.length === 1 ? 'linha encontrada' : 'linhas encontradas'}
          </p>

          {rows.length > 0 && (
            <div className="flex items-end gap-2">
              <div className="flex flex-1 flex-col gap-1">
                <label htmlFor="supplier-name" className="text-sm font-medium text-slate-700">
                  Fornecedor
                </label>
                <input
                  id="supplier-name"
                  type="text"
                  value={supplierName}
                  onChange={(event) => setSupplierName(event.target.value)}
                  placeholder="Nome do fornecedor"
                  className="rounded border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={handleCheckReferences}
                disabled={isMatching || !supplierName.trim() || !isSupabaseConfigured}
                className="rounded bg-slate-800 px-4 py-2 text-sm text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isMatching ? 'A verificar…' : 'Verificar referências'}
              </button>
            </div>
          )}

          {!isSupabaseConfigured && (
            <p className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800">
              Configuração do Supabase em falta. Defina NEXT_PUBLIC_SUPABASE_URL e
              NEXT_PUBLIC_SUPABASE_ANON_KEY para poder verificar referências.
            </p>
          )}

          {matchError && (
            <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
              {matchError}
            </p>
          )}

          <ul className="flex flex-col divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
            {rows.map((row, index) => (
              <ReferenceMatchRow
                key={index}
                row={row}
                supplierName={supplierName.trim()}
                match={matches?.get(row.reference)}
                onSaved={handleMappingSaved}
              />
            ))}
          </ul>

          {rows.length === 0 && (
            <p className="text-sm text-slate-500">O ficheiro não contém linhas para importar.</p>
          )}
        </section>
      )}
    </main>
  )
}
