import { afterEach, expect, it, vi } from 'vitest'
import en from '@/locales/startup/en-US.json'
import zh from '@/locales/startup/zh-Hans.json'
vi.mock('@/platform/desktop', () => ({ initializeDesktop: async () => { throw new Error('PRIVATE_DIAGNOSTIC') } }))
afterEach(() => { document.body.innerHTML = ''; localStorage.clear(); delete window.__BCD_RUNTIME__ })
it.each([['en-US', en.failed], ['zh-Hans', zh.failed]])('localizes startup failure before Vue mounts (%s)', async (locale, expected) => {
  vi.resetModules()
  document.body.innerHTML = '<div id="app"></div>'
  localStorage.setItem('preferredLocale', locale)
  await import('@/main')
  await vi.waitFor(() => expect(document.querySelector('#app')?.textContent).toBe(expected))
  expect(document.body.textContent).not.toContain('PRIVATE_DIAGNOSTIC')
})
