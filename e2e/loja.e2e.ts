import type { Page } from '@playwright/test'
import { baixarArquivo, conferirTela, entrar, expect, test } from './apoio'

const admin = 'Entrar como administrador'; const cliente = 'Entrar como cliente'
const adicionar = async (page: Page, id: string, opcao?: string) => { await page.goto(`loja/produto?id=${id}`); if (opcao) await page.getByRole('radio', { name: opcao, exact: true }).check(); await page.getByRole('button', { name: 'Adicionar ao carrinho' }).click(); await expect(page.getByRole('link', { name: /Ir para o carrinho/ })).toBeVisible() }
const endereco = async (page: Page) => { for (const [k, v] of [['Nome completo', 'Teste Silva'], ['Telefone', '(00) 91234-5678'], ['CEP', '30140071'], ['Cidade', 'Cidade'], ['Rua', 'Rua Um'], ['Número', '10'], ['Bairro', 'Centro']] as const) await page.getByLabel(k, { exact: true }).fill(v); await page.getByLabel('Estado').selectOption('MG') }

test('busca, filtra e ordena o catálogo', async ({ page }) => {
  await page.goto('loja/'); await expect(page.locator('.produtos li')).toHaveCount(8); await conferirTela(page)
  await page.getByLabel('Buscar produto').fill('MEDIA caramelo'); await expect(page.locator('.produtos li')).toHaveCount(1); await expect(page.locator('.produtos')).toContainText('Quintal')
  await page.getByLabel('Buscar produto').fill('zzz'); await expect(page.getByText('Nenhum produto encontrado.')).toBeVisible(); await conferirTela(page); await page.getByRole('button', { name: 'Limpar busca' }).click()
  await page.getByLabel('Ordenar').selectOption('maior'); await expect(page.locator('.produtos li').first()).toContainText('Moedor'); await page.getByRole('button', { name: 'Utensílios' }).click(); await expect(page.locator('.produtos li')).toHaveCount(1); expect(page.url()).toContain('ordem=maior'); await page.reload(); await expect(page.locator('.produtos li')).toHaveCount(1)
  await page.getByRole('banner').getByRole('link', { name: 'Serra Miúda' }).click(); await expect(page.locator('.produtos li')).toHaveCount(8); await page.getByLabel('Buscar produto').pressSequentially('moedor de manivela'); await expect(page.getByLabel('Buscar produto')).toHaveValue('moedor de manivela')
  await page.goto('loja/produto?id=nada'); await expect(page.getByText('não está mais à venda')).toBeVisible()
})
test('compra completa: variação, cupom, frete, cartão recusado e aprovado', async ({ page }) => {
  await page.goto('loja/carrinho'); await expect(page.getByText('Seu carrinho está vazio.')).toBeVisible(); await adicionar(page, 'brasa', '1 kg, moído'); await conferirTela(page); await expect(page.getByText('Restam 2 em estoque.')).toBeVisible()
  await page.getByRole('link', { name: /Ir para o carrinho/ }).click(); await page.getByRole('button', { name: 'Aumentar' }).click(); await expect(page.getByRole('button', { name: 'Aumentar' })).toBeDisabled(); await page.getByRole('button', { name: 'Diminuir' }).click()
  await page.getByLabel('CEP').fill('30140-071'); await expect(page.getByText(/Econômico/)).toBeVisible(); await page.getByLabel('Cupom').fill('nada'); await page.getByRole('button', { name: 'Aplicar' }).click(); await expect(page.getByText('não existe ou venceu')).toBeVisible()
  await page.getByLabel('Cupom').fill('bemvindo10'); await page.getByRole('button', { name: 'Aplicar' }).click(); await expect(page.getByText('- R$ 12,56')).toBeVisible(); await page.getByRole('radio', { name: /^Expresso/ }).check(); await conferirTela(page)
  await page.reload(); await expect(page.getByText('- R$ 12,56')).toBeVisible(); await page.getByRole('button', { name: 'Finalizar compra' }).click(); await page.getByRole('button', { name: cliente }).click()
  await expect(page.getByText('Pagamento de teste.')).toBeVisible(); await conferirTela(page); await page.getByRole('button', { name: /Confirmar/ }).click(); await expect(page.locator('.campo .erro').first()).toBeVisible()
  await endereco(page); await page.getByLabel('Resultado do teste').selectOption('recusado'); await page.getByRole('button', { name: /Confirmar R/ }).click(); await expect(page.getByText('Pagamento de teste recusado.')).toBeVisible()
  await page.getByLabel('Resultado do teste').selectOption('aprovado'); await page.getByRole('button', { name: /Confirmar R/ }).click(); await expect(page.getByText('Pedido recebido.')).toBeVisible(); await expect(page.locator('.pedido.novo')).toContainText('Pago'); await conferirTela(page)
  await expect(page.getByRole('link', { name: /Carrinho, 0/ })).toBeVisible(); await page.goto('loja/produto?id=brasa'); await page.getByRole('radio', { name: '1 kg, moído' }).check(); await expect(page.getByText('Restam 1 em estoque.')).toBeVisible()
})
test('pix de teste: paga um pedido e cancela outro', async ({ page }) => {
  await entrar(page, 'loja', cliente)
  for (const pagar of [true, false]) {
    await adicionar(page, 'caneca', 'Azul'); await page.goto('loja/checkout'); await endereco(page); await page.getByRole('radio', { name: 'Pix de teste' }).check(); await page.getByRole('button', { name: /Confirmar R/ }).click(); const p = page.locator('.pedido.novo'); await expect(p).toContainText('Aguardando pagamento')
    if (pagar) { await p.getByRole('button', { name: 'Simular pagamento' }).click(); await expect(p.locator('.etiqueta')).toHaveText('Pago') } else { await p.getByRole('button', { name: 'Cancelar pedido' }).click(); await page.getByRole('dialog').getByRole('button', { name: 'Cancelar pedido' }).click(); await expect(p.locator('.etiqueta')).toHaveText('Cancelado') }
  }
  await page.goto('loja/painel'); await expect(page.getByText('não tem acesso')).toBeVisible()
})
test('painel: pedidos, produtos, estoque e cupons', async ({ page }) => {
  await entrar(page, 'loja', admin); await conferirTela(page); const csv = await baixarArquivo(page, 'CSV'); expect(csv.dados.toString()).toContain('Quintal'); await baixarArquivo(page, 'Excel')
  await page.getByLabel('Situação').selectOption('separando'); await page.getByRole('button', { name: 'Abrir' }).click(); await page.getByLabel('Código de rastreio').fill('TESTE1'); await conferirTela(page); await page.getByRole('button', { name: 'Marcar como enviado' }).click(); await page.getByRole('dialog').getByRole('button', { name: 'Fechar', exact: true }).click(); await page.getByLabel('Situação').selectOption('enviado'); await expect(page.getByRole('table')).toContainText('1006')
  await page.getByRole('link', { name: 'Produtos' }).click(); await conferirTela(page); await page.getByRole('button', { name: 'Novo produto' }).click(); await page.getByLabel('Nome', { exact: true }).fill('Garoa'); await page.getByLabel('Categoria', { exact: true }).fill('Cafés'); await page.getByLabel('Descrição').fill('Café de teste'); await page.getByLabel('Preço').fill('25'); await page.getByLabel('Estoque inicial').fill('3'); await conferirTela(page); await page.getByRole('button', { name: 'Salvar produto' }).click()
  const l = page.getByRole('row', { name: /Garoa/ }); await l.getByRole('button', { name: 'Estoque' }).click(); await page.getByLabel('Ajuste de Único').fill('-9'); await page.getByRole('button', { name: 'Ajustar' }).click(); await expect(page.getByRole('dialog').getByText('não pode ficar negativo')).toBeVisible(); await page.getByLabel('Ajuste de Único').fill('4'); await page.getByRole('button', { name: 'Ajustar' }).click(); await expect(page.getByText('7 em estoque')).toBeVisible(); await page.getByRole('dialog').getByRole('button', { name: 'Fechar', exact: true }).click()
  await page.getByRole('link', { name: 'Cupons' }).click(); await conferirTela(page); await page.getByRole('button', { name: 'Novo cupom' }).click(); await page.getByLabel('Código').fill('teste5'); await page.getByLabel('Desconto (%)').fill('500'); await page.getByRole('button', { name: 'Salvar cupom' }).click(); await expect(page.getByText('vai de 1 a 100')).toBeVisible(); await page.getByLabel('Desconto (%)').fill('5'); await conferirTela(page); await page.getByRole('button', { name: 'Salvar cupom' }).click(); await expect(page.getByRole('table')).toContainText('TESTE5')
  await page.goto('loja/?busca=garoa'); await expect(page.locator('.produtos')).toContainText('25,00')
})
