import { afterEach, expect, it, vi } from 'vitest'
import { initializeDesktop } from '@/platform/desktop'
import { i18n, locale, setLocale } from '@/i18n'

const native = vi.hoisted(() => ({ configureConnection: vi.fn(async () => ({})), rawInvoke: vi.fn(async () => ({})) }))
vi.mock('@/platform/qt', () => native)
afterEach(() => { delete window.__BCD_RUNTIME__; native.rawInvoke.mockReset().mockResolvedValue({}) })

it('synchronizes native UI independently of login and rolls back persistence failures', async () => {
  window.__BCD_RUNTIME__ = { kind: 'qt', apiBaseUrl: 'http://127.0.0.1:1/api/v1', webBaseUrl: 'http://127.0.0.1:1' }
  await initializeDesktop(window.__BCD_RUNTIME__.apiBaseUrl)
  await setLocale('en-US')
  expect(native.rawInvoke).toHaveBeenLastCalledWith('app:locale', { locale: 'en-US' }, undefined)
  const storage = vi.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(() => { throw new Error('storage unavailable') })
  await expect(setLocale('zh-Hans')).rejects.toThrow('storage unavailable')
  expect(native.rawInvoke).toHaveBeenLastCalledWith('app:locale', { locale: 'en-US' }, undefined)
  expect(locale.value).toBe('en-US')
  expect(i18n.global.locale.value).toBe('en-US')
  expect(localStorage.getItem('preferredLocale')).toBe('en-US')
  storage.mockRestore()
  native.rawInvoke.mockRejectedValueOnce(new Error('native unavailable'))
  await expect(setLocale('zh-Hans')).rejects.toThrow('native unavailable')
  expect(locale.value).toBe('en-US')
})
