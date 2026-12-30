import { useTarefa } from '../contexto'
import { Botao } from './basicos'

export interface ColunaExportada<T> { titulo: string; valor: (i: T) => string | number; largura?: number }

/** Impede que um texto digitado por terceiros vire fórmula ao abrir a planilha. */
export const semFormula = (v: string) => (/^[=+\-@\t\r]/.test(v) ? `'${v}` : v)

export function gerarCsv<T>(itens: T[], colunas: ColunaExportada<T>[]) {
  const celula = (v: string | number) => {
    const s = typeof v === 'number' ? String(v).replace('.', ',') : semFormula(v)
    return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  // BOM e ponto e vírgula: o Excel em português abre com acentos e colunas certas.
  return '\ufeff' + [colunas.map((c) => celula(c.titulo)), ...itens.map((i) => colunas.map((c) => celula(c.valor(i))))].map((l) => l.join(';')).join('\r\n')
}
export function baixar(conteudo: Blob, nome: string) {
  const url = URL.createObjectURL(conteudo)
  const a = document.createElement('a')
  a.href = url
  a.download = nome
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

export function Exportar<T>({ itens, colunas, nome }: { itens: T[]; colunas: ColunaExportada<T>[]; nome: string }) {
  const { ocupado, rodar } = useTarefa()
  const arquivo = `${nome}-${new Date().toLocaleDateString('en-CA')}`
  const xlsx = () => rodar(async () => {
    const { default: escrever } = await import('write-excel-file/browser')
    const linhas = [
      colunas.map((c) => ({ value: c.titulo, fontWeight: 'bold' as const })),
      ...itens.map((i) => colunas.map((c) => {
        const v = c.valor(i)
        return typeof v === 'number' ? { type: Number, value: v } : { type: String, value: v }
      })),
    ]
    await escrever(linhas, { columns: colunas.map((c) => ({ width: c.largura ?? 20 })) }).toFile(`${arquivo}.xlsx`)
  }, 'Planilha baixada.')
  return (
    <>
      <Botao variante="secundario" icone="baixar" disabled={!itens.length} onClick={() => baixar(new Blob([gerarCsv(itens, colunas)], { type: 'text/csv;charset=utf-8' }), `${arquivo}.csv`)}>CSV</Botao>
      <Botao variante="secundario" icone="baixar" disabled={!itens.length} ocupado={ocupado} onClick={xlsx}>Excel</Botao>
    </>
  )
}
