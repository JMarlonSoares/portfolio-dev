import { dataBR, nomesOrdem, placaBR, reais, type ItemOrcamento, type Ordem, type OrcamentoPublico, type SituacaoOrcamento, type SituacaoOrdem } from '@pf/dominio'
import { Botao, Etiqueta, baixar, useTarefa, type Tom } from '@pf/core'
import { config } from '../cliente.config'

export const Placa = ({ placa, grande }: { placa: string; grande?: boolean }) => <span className={grande ? 'placa grande' : 'placa'}><i aria-hidden="true" />{placaBR(placa)}</span>
export const tomOrdem: Record<SituacaoOrdem, Tom> = { aberta: 'atencao', em_execucao: 'info', pronta: 'bom', entregue: 'neutro', cancelada: 'ruim' }
export const tomOrcamento: Record<SituacaoOrcamento, [string, Tom]> = { rascunho: ['Rascunho', 'neutro'], enviado: ['Aguardando resposta', 'atencao'], aprovado: ['Aprovado', 'bom'], recusado: ['Recusado', 'ruim'] }
export const EtiquetaOrcamento = ({ s }: { s: SituacaoOrcamento }) => <Etiqueta tom={tomOrcamento[s][1]}>{tomOrcamento[s][0]}</Etiqueta>

const etapas: SituacaoOrdem[] = ['aberta', 'em_execucao', 'pronta', 'entregue']
export function Etapas({ situacao }: { situacao: SituacaoOrdem }) {
  if (situacao === 'cancelada') return <Etiqueta tom="ruim">Ordem cancelada</Etiqueta>
  const n = etapas.indexOf(situacao)
  return <ol className="etapas">{etapas.map((e, i) => <li key={e} className={i < n ? 'feita' : i === n ? 'atual' : ''} aria-current={i === n ? 'step' : undefined}>{nomesOrdem[e]}</li>)}</ol>
}
export function Itens({ itens, desconto = 0, total }: { itens: Pick<ItemOrcamento, 'tipo' | 'descricao' | 'quantidade' | 'valor'>[]; desconto?: number; total: number }) {
  return (
    <table className="itens"><caption className="so-leitor">Itens</caption><thead><tr><th>Item</th><th>Qtd.</th><th>Valor</th></tr></thead>
      <tbody>{itens.map((i, k) => <tr key={k}><td>{i.descricao}<small>{i.tipo === 'peca' ? 'Peça' : 'Serviço'}{i.quantidade > 1 ? `, ${reais(i.valor)} cada` : ''}</small></td><td>{i.quantidade}</td><td>{reais(i.quantidade * i.valor)}</td></tr>)}</tbody>
      <tfoot>{desconto > 0 && <tr><td colSpan={2}>Desconto</td><td>- {reais(desconto)}</td></tr>}<tr><th colSpan={2} scope="row">Total</th><td>{reais(total)}</td></tr></tfoot></table>
  )
}

type DadosPdf = Omit<OrcamentoPublico, 'vencido' | 'respondidoEm'>
/** As fontes padrão do PDF só têm caracteres latinos; os demais viram "?". */
const limpo = (t: string) => t.replace(/\xa0/g, ' ').replace(/[^\t\n\x20-\x7e\xa0-\xff]/g, '?')
export async function gerarPdf(o: DadosPdf) {
  const { jsPDF } = await import('jspdf')
  const d = new jsPDF({ unit: 'mm', format: 'a4' })
  const [e, dir] = [18, 192]
  let y = 0
  const texto = (t: string, x: number, o2: { t?: number; b?: boolean; c?: string; dir?: boolean; larg?: number } = {}) => {
    d.setFont('helvetica', o2.b ? 'bold' : 'normal').setFontSize(o2.t ?? 10).setTextColor(o2.c ?? config.cores.texto)
    const linhas = d.splitTextToSize(limpo(t), o2.larg ?? 174) as string[]
    d.text(linhas, x, y, { align: o2.dir ? 'right' : 'left' })
    return linhas.length * (o2.t ?? 10) * 0.46
  }
  const pular = (mm: number) => { if (y + mm > 278) { d.addPage(); y = 22 } }
  d.setFillColor(config.cores.texto).rect(0, 0, 210, 30, 'F').setFillColor(config.cores.primaria).rect(0, 30, 210, 2, 'F')
  y = 14; texto(config.nome, e, { t: 20, b: true, c: '#ffffff' }); texto(`Orçamento ${o.numero}`, dir, { t: 14, b: true, c: '#ffffff', dir: true })
  y = 22; texto(`${config.contatos.endereco}  |  ${config.contatos.telefone}`, e, { t: 9, c: '#ffffff' })
  y = 44; texto(o.cliente, e, { t: 13, b: true, larg: 110 }); texto(`Emitido em ${dataBR(o.criadoEm)}`, dir, { dir: true })
  y = 51; texto(`${o.veiculo}, placa ${placaBR(o.placa)}`, e, { larg: 110 }); texto(`Válido até ${dataBR(o.validade)}`, dir, { dir: true })
  y = 61; y += texto(`Relato: ${o.queixa}`, e) + 7
  const cabeca = () => { d.setFillColor(config.cores.fundo).rect(e - 2, y - 5, 178, 8, 'F'); texto('Item', e, { b: true }); texto('Qtd.', 135, { b: true, dir: true }); texto('Unitário', 163, { b: true, dir: true }); texto('Total', dir, { b: true, dir: true }); y += 9 }
  cabeca()
  for (const i of o.itens) {
    const antes = d.getNumberOfPages(); pular(12); if (d.getNumberOfPages() > antes) cabeca()
    texto(String(i.quantidade), 135, { dir: true }); texto(reais(i.valor), 163, { dir: true }); texto(reais(i.quantidade * i.valor), dir, { dir: true }); y += texto(i.descricao, e, { larg: 100 }) + 3
    d.setDrawColor(config.cores.borda).line(e, y - 4, dir, y - 4); y += 2
  }
  pular(40); y += 3
  if (o.desconto) { texto('Desconto', 163, { dir: true }); texto(`- ${reais(o.desconto)}`, dir, { dir: true }); y += 7 }
  texto('Total', 163, { t: 14, b: true, dir: true }); texto(reais(o.total), dir, { t: 14, b: true, dir: true }); y += 14
  if (o.observacoes) y += texto(o.observacoes, e) + 5
  texto(config.textos.rodapePdf, e, { t: 9 })
  const n = d.getNumberOfPages()
  for (let p = 1; p <= n; p++) { d.setPage(p); y = 289; texto(`Página ${p} de ${n}`, dir, { t: 8, dir: true }); if (import.meta.env.VITE_MODO !== 'producao') texto('Documento de demonstração, com dados fictícios.', e, { t: 8 }) }
  return d.output('blob')
}
export function BotaoPdf({ o, variante = 'secundario' }: { o: DadosPdf; variante?: 'secundario' | 'discreto' }) {
  const { ocupado, rodar } = useTarefa()
  if (!config.modulos.pdf) return null
  return <Botao variante={variante} icone="baixar" ocupado={ocupado} onClick={() => rodar(async () => baixar(await gerarPdf(o), `orcamento-${o.numero}.pdf`), 'PDF baixado.')}>PDF</Botao>
}
export const linkOrcamento = (token: string) => `${location.origin}${import.meta.env.BASE_URL}orcamento#${token}`
export const ultimaMudanca = (o: Ordem) => o.historico.at(-1)?.em ?? o.criadoEm
