import { expect, test } from '@playwright/test'

test('leaving a calculated route keeps the application mounted', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto('/rotas')
  const unit = page.locator('select').nth(1)
  const option = unit.locator('option', { hasText: 'PB-TAUBATE' })
  await expect(option).toBeAttached()
  await unit.selectOption((await option.getAttribute('value'))!)
  await page.getByRole('button', { name: 'Calcular rota', exact: true }).click()
  await expect(page.locator('.route-alternative').first()).toBeVisible({ timeout: 60_000 })
  const cartography = await page.locator('.route-workspace > .map').boundingBox()
  for (const card of await page.locator('.route-alternative').all()) {
    const box = await card.boundingBox()
    expect(box!.y).toBeGreaterThanOrEqual(cartography!.y + cartography!.height - 1)
  }
  const standard = page.locator('.route-alternative--standard')
  await standard.focus()
  await page.keyboard.press('Enter')
  await expect(standard).toBeFocused()
  const menu = page.getByRole('button', { name: 'Abrir menu' })
  if (await menu.isVisible()) await menu.click()
  await page.getByRole('link', { name: 'Ocorrências', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Ocorrências', exact: true })).toBeVisible()
  expect(errors).toEqual([])
})

test('all themes persist and preserve readable text', async ({ page }) => {
  await page.goto('/viaturas')
  for (const [label, value] of [['Claro', 'light'], ['Grafite', 'graphite'], ['Noturno', 'dark']]) {
    await page.getByRole('button', { name: 'Escolher tema' }).click()
    await page.getByRole('menuitemradio', { name: label }).click()
    await expect(page.locator('html')).toHaveAttribute('data-theme', value)
    const contrast = await page.evaluate(() => {
      const colors = getComputedStyle(document.documentElement)
      const luminance = (token: string) => {
        const hex = colors.getPropertyValue(token).trim().replace('#', '')
        const rgb = [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4)
        return rgb[0] * .2126 + rgb[1] * .7152 + rgb[2] * .0722
      }
      return ['--color-ink', '--color-ink-muted', '--color-ink-soft'].flatMap(ink => ['--color-canvas', '--color-surface', '--color-surface-muted'].map(surface => {
        const a = luminance(ink), b = luminance(surface)
        return (Math.max(a, b) + .05) / (Math.min(a, b) + .05)
      }))
    })
    expect(Math.min(...contrast), value).toBeGreaterThanOrEqual(4.5)
    await page.reload()
    await expect(page.locator('html')).toHaveAttribute('data-theme', value)
  }
  await page.keyboard.press('Shift+P')
  await expect(page.getByRole('button', { name: 'Apresentação', exact: true })).toHaveCount(0)
  await expect(page.getByRole('complementary', { name: 'Modo apresentação' })).toHaveCount(0)
})

test('pages remain usable through repeated navigation', async ({ page }, info) => {
  test.setTimeout(240_000)
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('response', response => { if (response.url().includes(':3333/api/') && response.status() >= 400) errors.push(`${response.status()} ${response.url()}`) })
  await page.goto('/')
  for (const [path, heading] of [['/ocorrencias', 'Ocorrências'], ['/despachos', 'Despachos'], ['/rotas', 'Rotas'], ['/cobertura', 'Cobertura'], ['/estatisticas', 'Estatísticas'], ['/rede-neural', 'IA'], ['/efetivo', 'Efetivo'], ['/viaturas', 'Viaturas'], ['/garagem', 'Garagem 3D'], ['/guarnicoes', 'Guarnições'], ['/turnos', 'Turnos'], ['/unidades', 'Unidades'], ['/hidrantes', 'Pontos de água'], ['/terminal', 'Qual viatura é esta?'], ['/telao', 'Painel da central'], ['/', 'Painel operacional']]) {
    await page.evaluate(path => { history.pushState({}, '', path); window.dispatchEvent(new PopStateEvent('popstate')) }, path)
    await expect(page.locator('h1').first()).toHaveText(heading)
    await expect(page.locator('h1').first()).toBeVisible()
    await expect(page.getByRole('status').filter({ hasText: /Carregando|Consultando|Calculando/ })).toHaveCount(0, { timeout: 45_000 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), path).toBeLessThanOrEqual(1)
    if (['/rotas', '/rede-neural', '/viaturas'].includes(path)) await page.screenshot({ path: info.outputPath(`${path.slice(1)}.png`), fullPage: true })
  }
  expect(errors).toEqual([])
})
