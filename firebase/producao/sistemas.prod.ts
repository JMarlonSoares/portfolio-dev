import { expect, test, type Page } from '@playwright/test'
import { getApps, initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'

if (!process.env.FIREBASE_AUTH_EMULATOR_HOST) throw new Error('Rode com npm run teste:producao (usa os emuladores).')
if (!getApps().length) initializeApp({ projectId: 'demo-portfolio' })
const senha = 'so-no-emulador'
let n = 0
async function conta(papel: 'admin' | 'entregador' | 'cliente') {
  const email = `${papel}-${Date.now()}-${++n}-${test.info().workerIndex}@teste.example`
  const { uid } = await getAuth().createUser({ email, password: senha, displayName: `Teste ${papel}`, emailVerified: true })
  if (papel !== 'cliente') await getAuth().setCustomUserClaims(uid, { papel })
  return { email, uid }
}
async function entrar(page: Page, app: string, email: string) {
  await page.goto(`${app}/entrar`); await expect(page.getByText('Acesso rápido')).toHaveCount(0); await expect(page.getByText('Restaurar dados')).toHaveCount(0)
  await page.getByLabel('E-mail').fill(email); await page.getByLabel('Senha').fill(senha); await page.getByRole('button', { name: 'Entrar', exact: true }).click(); await expect(page.getByRole('heading', { name: 'Entrar', exact: true })).toHaveCount(0)
}
test('senha errada, cadastro de cliente e painel bloqueado', async ({ page }) => {
  const { email } = await conta('cliente'); await page.goto('agenda/entrar'); await page.getByLabel('E-mail').fill(email); await page.getByLabel('Senha').fill('errada123'); await page.getByRole('button', { name: 'Entrar', exact: true }).click(); await expect(page.getByText('E-mail ou senha incorretos.')).toBeVisible()
  await page.getByRole('button', { name: 'Criar conta' }).click(); await page.getByLabel('Nome').fill('Pessoa Teste'); await page.getByLabel('E-mail').fill(`nova-${Date.now()}@teste.example`); await page.getByLabel('Senha').fill(senha); await page.getByRole('button', { name: 'Criar conta' }).click(); await expect(page).toHaveURL(/agenda\/conta/)
  await page.goto('agenda/painel'); await expect(page.getByText('não tem acesso')).toBeVisible()
})
test('site: mensagem do formulário chega ao painel', async ({ page }) => {
  await page.goto('site/contato'); await page.getByLabel('Nome').fill('Visita Teste'); await page.getByLabel('Telefone').fill('(00) 90000-0000')
  await page.getByLabel('E-mail').fill('visita@teste.example'); await page.getByLabel('Assunto').selectOption({ index: 1 }); await page.getByLabel('Mensagem').fill('Quero um orçamento de teste.'); await page.getByLabel(/Autorizo o uso/).check()
  await page.locator('form').getByRole('button').last().click(); const admin = await conta('admin'); await expect(page.getByLabel('Mensagem')).toHaveCount(0); await entrar(page, 'site', admin.email); await page.goto('site/painel'); await expect(page.getByText('Quero um orçamento de teste.')).toBeVisible()
})
test('logística: central, entregador com localização real e rastreio', async ({ browser }) => {
  const admin = await conta('admin'); const teo = await conta('entregador')
  const [c1, c2, c3] = await Promise.all([browser.newContext(), browser.newContext({ permissions: ['geolocation'], geolocation: { latitude: -23.001, longitude: -40.001, accuracy: 9 } }), browser.newContext()])
  const [a, e, v] = await Promise.all([c1.newPage(), c2.newPage(), c3.newPage()])
  await entrar(a, 'logistica', admin.email); await a.goto('logistica/painel/entregadores'); await a.getByRole('button', { name: 'Novo entregador' }).click()
  for (const [k, x] of [['Nome', 'Entregador Teste'], ['Telefone', '(00) 90000-0000'], ['Veículo', 'Moto']] as const) await a.getByLabel(k).fill(x); await a.getByLabel(/Código da conta/).fill(teo.uid); await a.getByRole('button', { name: 'Salvar' }).click(); await expect(a.getByRole('table')).toContainText('Entregador Teste')
  await a.goto('logistica/painel/entregas'); await a.getByRole('button', { name: 'Nova entrega' }).click(); await a.getByLabel('Cliente', { exact: true }).fill('Cliente Teste'); await a.getByLabel('Endereço', { exact: true }).fill('Rua Teste, 1'); await a.getByLabel('Latitude e longitude').fill('-23.002, -40.002'); await a.getByRole('button', { name: 'Salvar entrega' }).click()
  const codigo = await a.locator('dialog strong').first().innerText(); await a.getByLabel('Entregador de Cliente Teste').selectOption({ label: 'Entregador Teste' })
  await entrar(e, 'logistica', teo.email); await expect(e).toHaveURL(/entregador/); await expect(e.locator('.paradas')).toContainText('Cliente Teste'); await expect(e.getByRole('button', { name: 'Simular GPS' })).toHaveCount(0)
  await e.getByRole('button', { name: 'Iniciar rota' }).click(); await e.getByRole('button', { name: 'Usar minha localização real' }).click(); await e.getByRole('button', { name: 'Autorizar' }).click(); await expect(e.getByText('Posição aceita, precisão de 9 m.')).toBeVisible()
  await v.goto(`logistica/rastreio?codigo=${codigo}`); await expect(v.getByRole('heading', { name: 'Você é a próxima parada' })).toBeVisible(); await expect(v.locator('.veiculo')).toHaveCount(1)
  await e.getByRole('button', { name: 'Entregar', exact: true }).click(); await e.getByLabel('Quem recebeu').fill('Quem Recebeu'); await e.getByRole('button', { name: 'Usar o nome digitado' }).click(); await e.getByRole('button', { name: 'Confirmar entrega' }).click(); await expect(e.locator('.encerradas')).toContainText('Cliente Teste')
  await expect(a.getByText(/Recebido por Quem Recebeu/)).toBeVisible(); await Promise.all([c1.close(), c2.close(), c3.close()])
})
test('loja: compra é recusada sem meio de pagamento real', async ({ page }) => {
  const id = `cafe-${Date.now()}`; await getFirestore().collection('produtos').doc(id).set({ nome: 'Café Teste', categoria: 'Cafés', descricao: 'Teste', imagem: '', notas: '', arte: { forma: 'pacote', motivo: 'sol', cor: '#14513a' }, ativo: true, variacoes: [{ id: 'v1', nome: 'Único', preco: 2500, estoque: 3, peso: 250 }] })
  const { email } = await conta('cliente'); await entrar(page, 'loja', email); await page.goto(`loja/produto?id=${id}`); await page.getByRole('button', { name: 'Adicionar ao carrinho' }).click(); await page.goto('loja/checkout')
  for (const [k, v] of [['Nome completo', 'Teste Silva'], ['Telefone', '(00) 91234-5678'], ['CEP', '30140071'], ['Cidade', 'Cidade'], ['Rua', 'Rua Um'], ['Número', '10'], ['Bairro', 'Centro']] as const) await page.getByLabel(k, { exact: true }).fill(v); await page.getByLabel('Estado').selectOption('MG')
  await page.getByRole('button', { name: /Confirmar R/ }).click(); await expect(page.getByText('O pagamento ainda não foi configurado nesta loja.').first()).toBeVisible(); expect((await getFirestore().collection('pedidos').get()).size).toBe(0)
})
