import type { Page } from '@playwright/test'
import { baixarArquivo, conferirTela, entrar, expect, test } from './apoio'

const cliente = 'Entrar como cliente'; const admin = 'Entrar como administrador'
/** Escolhe o primeiro horário do enésimo dia aberto. */
async function escolher(page: Page, n = 1) {
  const area = page.locator('.horario')
  const dias = area.locator('.dias button:enabled')
  for (let i = n; i < n + 6; i++) {
    await dias.nth(i).click()
    await expect(area.locator('.horas,.vazio')).toBeVisible()
    if (await area.locator('.horas button').count()) break
  }
  const b = area.locator('.horas button').first(); const h = (await b.textContent())!; await b.click()
  return { h, dia: (await area.locator('.dia-atual').textContent())! }
}
test('agendar sem login, entrar, confirmar, remarcar e cancelar', async ({ page }) => {
  await page.goto('agenda/'); await conferirTela(page)
  await page.getByRole('button', { name: /^Barba/ }).click()
  await page.getByRole('button', { name: /^Otto/ }).click()
  const { h, dia } = await escolher(page)
  await page.getByLabel('Nome').fill('Teste Silva'); await page.getByLabel('Telefone').fill('123')
  await conferirTela(page)
  await page.getByRole('button', { name: 'Entrar e confirmar' }).click(); await page.getByRole('button', { name: cliente }).click()
  await page.getByRole('button', { name: 'Confirmar horário' }).click(); await expect(page.getByText('Informe um telefone com DDD.')).toBeVisible()
  await page.getByLabel('Telefone').fill('(00) 91234-5678'); await page.getByRole('button', { name: 'Confirmar horário' }).click()
  const t = page.locator('.ticket.novo'); await expect(t).toContainText('Barba'); await expect(t).toContainText(`das ${h}`); await expect(t).toContainText(dia)
  await conferirTela(page)
  // O horário sumiu para os outros.
  await page.goto('agenda/'); await page.getByRole('button', { name: /^Barba/ }).click(); await page.getByRole('button', { name: /^Otto/ }).click()
  await page.getByRole('button', { name: dia }).click(); await expect(page.locator('.dia-atual')).toHaveText(dia); await expect(page.locator('.horas').getByRole('button', { name: h, exact: true })).toHaveCount(0)
  await page.goto('agenda/conta')
  const meu = page.locator('.ticket', { hasText: 'Barba' })
  await meu.getByRole('button', { name: 'Remarcar' }).click(); const novo = await escolher(page, 2); await conferirTela(page)
  await page.getByRole('button', { name: `Mudar para ${novo.h}` }).click(); await expect(meu).toContainText(`das ${novo.h}`)
  await meu.getByRole('button', { name: 'Cancelar' }).click(); await page.getByRole('button', { name: 'Cancelar horário' }).click()
  await expect(meu).toHaveCount(0); await expect(page.locator('.antigos')).toContainText('Cancelado')
})
test('painel: criar, bloquear, concluir e exportar', async ({ page }) => {
  await entrar(page, 'agenda', admin); await conferirTela(page)
  await page.getByRole('button', { name: 'Novo agendamento' }).click()
  await page.getByLabel('Cliente').fill('Balcão Teste'); await page.getByLabel('Telefone').fill('(00) 91111-2222'); await page.getByLabel('Serviço').selectOption('barba')
  await escolher(page, 1); await page.getByRole('dialog').getByRole('button', { name: /Agendar às/ }).click(); await expect(page.getByText('Agendamento criado.')).toBeVisible()
  await page.getByRole('link', { name: 'Agendamentos' }).click(); await page.getByLabel('Buscar').fill('balcao'); await conferirTela(page)
  const csv = await baixarArquivo(page, 'CSV'); expect(csv.dados.toString()).toContain('Balcão Teste'); await baixarArquivo(page, 'Excel')
  await page.getByRole('button', { name: 'Abrir' }).click(); await page.getByRole('button', { name: 'Concluir' }).click(); await expect(page.getByRole('table')).toContainText('Concluído')
  await page.getByRole('link', { name: 'Dia', exact: true }).click()
  // Domingo não tem expediente nem agendamentos: o bloqueio sempre cabe.
  const d = new Date(); d.setDate(d.getDate() + ((7 - d.getDay()) % 7 || 7)); const domingo = d.toLocaleDateString('en-CA')
  await page.getByLabel('Ir para a data').fill(domingo); await expect(page.getByText('Sem expediente neste dia.')).toBeVisible()
  await page.getByRole('button', { name: 'Bloquear horário' }).click(); await page.getByLabel('Profissional').selectOption('nina'); await page.getByLabel('Motivo').fill('Curso')
  await page.getByRole('dialog').getByRole('button', { name: 'Bloquear' }).click()
  const b = page.getByRole('button', { name: /12:00 Bloqueado/ }); await expect(b).toBeVisible(); await b.click(); await page.getByRole('button', { name: 'Liberar' }).click(); await expect(b).toHaveCount(0)
})
test('cadastros: profissional, serviço, regras e clientes', async ({ page }) => {
  await entrar(page, 'agenda', admin)
  await page.getByRole('link', { name: 'Serviços' }).click(); await page.getByRole('button', { name: 'Novo serviço' }).click()
  await page.getByLabel('Nome').fill('Hidratação'); await page.getByLabel('Preço em reais').fill('abc'); await page.getByRole('button', { name: 'Salvar' }).click(); await expect(page.getByText('Informe um valor válido.')).toBeVisible()
  await page.getByLabel('Preço em reais').fill('59,90'); await conferirTela(page); await page.getByRole('button', { name: 'Salvar' }).click(); await expect(page.getByRole('table')).toContainText('59,90'); await conferirTela(page)
  await page.getByRole('link', { name: 'Profissionais' }).click(); await page.getByRole('button', { name: 'Novo profissional' }).click(); await page.getByLabel('Nome').fill('Zeca'); await page.getByLabel('Hidratação').check()
  await page.getByRole('button', { name: 'Incluir intervalo' }).first().click(); await conferirTela(page); await page.getByRole('button', { name: 'Salvar' }).click(); await expect(page.getByRole('table')).toContainText('Zeca')
  await page.getByRole('link', { name: 'Regras' }).click(); await page.getByLabel('Intervalo entre horários').fill('0'); await page.getByRole('button', { name: 'Salvar regras' }).click(); await expect(page.getByText('Use intervalos de 5 a 120 minutos.')).toBeVisible()
  await page.getByLabel('Intervalo entre horários').fill('15'); await page.getByRole('button', { name: 'Salvar regras' }).click(); await expect(page.getByText('Regras salvas.')).toBeVisible(); await conferirTela(page)
  await page.getByRole('link', { name: 'Clientes' }).click(); await page.getByRole('button', { name: 'Novo cliente' }).click(); await page.getByLabel('Nome', { exact: true }).fill('Novo Cliente'); await page.getByRole('dialog').getByLabel('Telefone').fill('(00) 90000-1111')
  await page.getByRole('button', { name: 'Salvar' }).click(); await expect(page.getByRole('table')).toContainText('Novo Cliente'); await conferirTela(page)
})
test('permissões: cliente não abre o painel; conta nova funciona', async ({ page }) => {
  await entrar(page, 'agenda', cliente); await page.goto('agenda/painel'); await expect(page.getByText('não tem acesso')).toBeVisible()
  await page.goto('agenda/conta'); await page.getByRole('button', { name: 'Sair' }).click()
  await page.goto('agenda/entrar'); await page.getByRole('button', { name: 'Criar conta' }).click(); await page.getByLabel('Nome').fill('Pessoa Nova'); await page.getByLabel('E-mail').fill('nova@exemplo.example'); await page.getByLabel('Senha').fill('senha-de-teste')
  await page.getByRole('button', { name: 'Criar conta' }).click(); await expect(page.getByText('Você não tem horários marcados.')).toBeVisible()
})
