import type { Page } from '@playwright/test'
import { baixarArquivo, conferirTela, entrar, expect, test } from './apoio'

const admin = 'Entrar como administrador'
const falar = async (page: Page, t: string) => { await page.getByLabel('Escreva como cliente').fill(t); await page.getByRole('button', { name: 'Enviar' }).click(); await expect(page.locator('.digitando')).toHaveCount(0) }
const ultima = (page: Page) => page.locator('.fala').last()
const modo = async (page: Page, nome: string) => { await page.getByRole('group', { name: 'Modo do atendimento' }).getByText(nome, { exact: true }).click() }

test('bot por regras: agenda tocando nas opções', async ({ page }) => {
  await page.goto('atendimento/'); await expect(page.getByText('Respostas simuladas.')).toBeVisible(); await conferirTela(page)
  await modo(page, 'Bot por regras'); await falar(page, 'oi'); await conferirTela(page)
  await page.getByRole('log').getByRole('button', { name: /Agendar/ }).click(); await expect(ultima(page)).toContainText('Qual serviço')
  await page.getByRole('log').getByRole('button', { name: /Banho/ }).first().click(); await expect(ultima(page)).toContainText('Qual prefere')
  await falar(page, '2'); await expect(ultima(page)).toContainText('Horários para'); await falar(page, '1'); await expect(ultima(page)).toContainText('Confirma?')
  await falar(page, 'quero outra coisa'); await expect(ultima(page)).toContainText('Não entendi'); await falar(page, '1'); await expect(ultima(page)).toContainText('Pronto!')
})
test('IA simulada: agenda com frase livre e o horário aparece no painel', async ({ page }) => {
  await page.goto('atendimento/'); await modo(page, 'IA'); await falar(page, 'Quero vacina na terça às 10h'); await expect(ultima(page)).toContainText('Vacina')
  // Se a vaga das 10h estiver tomada nos dados fictícios, escolhe a primeira sugerida.
  if (!(await ultima(page).textContent())!.includes('Confirma?')) await page.getByRole('log').getByRole('button').first().click()
  await expect(ultima(page)).toContainText('Confirma?'); await falar(page, 'sim'); await expect(ultima(page)).toContainText('Pronto!'); await conferirTela(page)
  await entrar(page, 'atendimento', admin); await page.getByRole('link', { name: 'Horários' }).click(); await page.getByLabel('Origem').selectOption('conversa')
  const linha = page.getByRole('row', { name: /Você \(cliente\)/ }); await expect(linha).toContainText('Vacina'); await expect(linha).toContainText('Conversa'); await conferirTela(page)
  await baixarArquivo(page, 'CSV'); await linha.getByRole('button', { name: 'Cancelar' }).click(); await page.getByRole('dialog').getByRole('button', { name: 'Cancelar horário' }).click(); await expect(linha).toHaveCount(0)
})
test('transferência para humano, resposta da equipe e volta ao bot', async ({ page }) => {
  await page.goto('atendimento/'); await falar(page, 'Quero falar com uma pessoa'); await expect(page.getByText('Conversa transferida para a equipe.')).toBeVisible(); await expect(page.locator('.bastidores')).toContainText('Na fila da equipe')
  await falar(page, 'Tem alguém aí?'); await expect(ultima(page)).toContainText('Tem alguém aí?')
  await entrar(page, 'atendimento', admin); await expect(page.getByText('2 aguardando a equipe')).toBeVisible(); await conferirTela(page)
  await page.getByRole('button', { name: /Você \(cliente\)/ }).click(); await conferirTela(page); await page.getByRole('button', { name: 'Assumir' }).click()
  await page.getByLabel('Responder ao cliente').fill('Oi! Sou da equipe.'); await page.getByRole('button', { name: 'Enviar' }).click(); await expect(ultima(page)).toContainText('Sou da equipe'); await conferirTela(page)
  const csv = await baixarArquivo(page, 'CSV'); expect(csv.dados.toString()).toContain('Sou da equipe'); await baixarArquivo(page, 'Excel')
  await page.goto('atendimento/'); await expect(ultima(page)).toContainText('Sou da equipe')
  await page.goto('atendimento/painel'); await page.getByRole('button', { name: /Você \(cliente\)/ }).click(); await page.getByRole('button', { name: 'Devolver ao bot' }).click(); await page.getByLabel('Quem responde').selectOption('regras'); await expect(page.getByText('Modo alterado.')).toBeVisible()
  await page.getByRole('button', { name: 'Excluir conversa' }).click(); await page.getByRole('dialog').getByRole('button', { name: 'Excluir' }).click(); await expect(page.getByRole('button', { name: /Você \(cliente\)/ })).toHaveCount(0)
  await page.goto('atendimento/'); await expect(page.getByText('Mande uma mensagem')).toBeVisible()
})
test('textos, serviços e equipe mudam pelo painel', async ({ page }) => {
  await entrar(page, 'atendimento', admin); await page.getByRole('link', { name: 'Textos' }).click(); await page.getByLabel('Saudação').fill('Oi'); await page.getByRole('button', { name: 'Salvar textos' }).click(); await expect(page.getByText('Textos salvos.')).toHaveCount(0)
  await page.getByLabel('Saudação').fill('Saudação nova do teste!'); await page.getByRole('button', { name: 'Salvar textos' }).click(); await expect(page.getByText('Textos salvos.')).toBeVisible(); await conferirTela(page)
  for (const r of ['Serviços', 'Equipe']) { await page.getByRole('link', { name: r }).click(); await expect(page.getByRole('table')).toBeVisible(); await conferirTela(page) }
  await page.goto('atendimento/'); await falar(page, 'oi'); await expect(ultima(page)).toContainText('Saudação nova do teste!')
  await page.getByRole('button', { name: 'Recomeçar' }).click(); await expect(page.getByText('Mande uma mensagem')).toBeVisible()
})
