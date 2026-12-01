import { test, expect } from './fixtures/test'
import { createAdminUser, createMinimalDocx, createMinimalXlsx, createMinimalPptx, uploadSampleFile } from './helpers/api'

test.use({ trace: 'off', screenshot: 'off', video: 'off' })
const api = process.env.E2E_BACKEND_URL!
test('switches untouched validation and existing errors in both directions', async ({ page }) => {
  await page.goto('/login')
  await page.getByTestId('locale-switcher').selectOption('zh-Hans')
  await page.locator('form button[type=submit]').click()
  await expect(page.locator('.o-input__error').first()).toHaveText('请输入用户名')
  await page.getByTestId('locale-switcher').selectOption('en-US')
  await expect(page.locator('.o-input__error').first()).toHaveText('Enter your username')
  await page.getByTestId('locale-switcher').selectOption('zh-Hans')
  await expect(page.locator('.o-input__error').first()).toHaveText('请输入用户名')
})

test('persists the selected account language across reload', async ({ page, e2eUser }) => {
  await page.goto('/login')
  await page.getByLabel('用户名').fill(e2eUser.username)
  await page.getByLabel('密码', { exact: true }).fill(e2eUser.password)
  await page.locator('form button[type=submit]').click()
  await page.waitForURL('**/files')
  await page.goto('/profile')
  const saved = page.waitForResponse(response => response.url().endsWith('/auth/preferences/locale') && response.request().method() === 'PUT')
  await page.getByTestId('locale-switcher').selectOption('en-US')
  expect((await saved).status()).toBe(200)
  await expect(page.locator('html')).toHaveAttribute('lang', 'en-US')
  await page.reload()
  await expect(page.getByTestId('locale-switcher')).toHaveValue('en-US')
  await page.getByTestId('locale-switcher').selectOption('zh-Hans')
  await expect(page.locator('html')).toHaveAttribute('lang', 'zh-Hans')
})

test('opens all three document types with the signed account locale and localizes script failures', async ({ page, request, e2eUser }) => {
  test.setTimeout(240_000)
  await page.route('**/web-apps/apps/api/documents/api.js', async route => {
    const response = await route.fetch()
    const body = await response.text()
    // Observe the official readiness event without persisting or modifying signed fields.
    await route.fulfill({ response, body: body + `
;(() => {
      const Original = window.DocsAPI.DocEditor;
      window.DocsAPI.DocEditor = function(id, config) {
        window.__i18nDocumentReady = false;
        return new Original(id, { ...config, events: { ...config.events, onDocumentReady(event) {
          window.__i18nDocumentReady = true;
          config.events?.onDocumentReady?.(event);
        } } });
      };
    })();` })
  })
  const files = [
    { name: 'i18n.docx', body: createMinimalDocx('i18n document') },
    { name: 'i18n.xlsx', body: createMinimalXlsx('i18n sheet') },
    { name: 'i18n.pptx', body: createMinimalPptx('i18n slides') },
  ]
  await page.goto('/login')
  await page.getByLabel('用户名').fill(e2eUser.username)
  await page.getByLabel('密码', { exact: true }).fill(e2eUser.password)
  await page.locator('form button[type=submit]').click()
  await page.waitForURL('**/files')
  for (const item of files) await uploadSampleFile(request, e2eUser.accessToken, null, item.name, item.body)
  for (const locale of ['en-US', 'zh-Hans']) {
    const changed = await request.put(`${api}/api/v1/auth/preferences/locale`, {
      headers: { Authorization: `Bearer ${e2eUser.accessToken}` }, data: { preferredLocale: locale },
    })
    expect(changed.status()).toBe(200)
    await page.goto('/files'); await page.reload()
    for (const item of files) {
      await page.getByTestId(`file-card-${item.name}`).click({ button: 'right' })
      await page.getByRole('menuitem', { name: locale === 'en-US' ? 'Open document' : '打开文档', exact: true }).click()
      await expect(page.getByTestId('onlyoffice-shell').locator('iframe').first()).toBeVisible({ timeout: 60_000 })
      // Inspect only a public language indicator; never persist signed config or frame URLs.
      await page.waitForFunction(() => (window as any).__i18nDocumentReady === true, undefined, { timeout: 90_000 })
      const frame = page.frames().find(value => /documenteditor|spreadsheeteditor|presentationeditor/.test(value.url()))
      expect(Boolean(frame)).toBe(true)
      const lang = await frame!.evaluate(() => new URL(location.href).searchParams.get('lang'))
      expect(lang?.startsWith(locale === 'en-US' ? 'en' : 'zh')).toBe(true)
      await page.getByRole('dialog').locator('.o-modal__close').click()
    }
  }
  // A new page forces a fresh script fetch instead of the existing loader cache.
  await page.reload()
  await page.route('**/web-apps/apps/api/documents/api.js', route => route.abort())
  await page.getByTestId('file-card-i18n.docx').click({ button: 'right' })
  await page.getByRole('menuitem', { name: '打开文档', exact: true }).click()
  await expect(page.locator('.onlyoffice-shell__error')).toBeVisible()
  expect(await page.locator('.onlyoffice-shell__error').innerText()).not.toContain('ReferenceError')
})

test('synchronizes Grafana language with the administrator preference', async ({ browser, request }) => {
  const user = await createAdminUser(request)
  const context = await browser.newContext({ baseURL: process.env.E2E_FRONTEND_URL })
  try {
    for (const locale of ['en-US', 'zh-Hans']) {
      const changed = await context.request.put(`${api}/api/v1/auth/preferences/locale`, {
        headers: { Authorization: `Bearer ${user.accessToken}` }, data: { preferredLocale: locale },
      })
      expect(changed.status()).toBe(200)
      const session = await context.request.post('/api/v1/admin/grafana/session', { headers: { Authorization: `Bearer ${user.accessToken}` } })
      expect(session.status()).toBe(200)
      const grafana = await context.newPage()
      await grafana.goto('/grafana/')
      await expect.poll(() => grafana.evaluate(() => (window as unknown as { grafanaBootData?: { user?: { language?: string } } }).grafanaBootData?.user?.language)).toBe(locale === 'en-US' ? 'en-US' : 'zh-Hans')
      await grafana.close()
    }
  } finally { await context.close() }
})
