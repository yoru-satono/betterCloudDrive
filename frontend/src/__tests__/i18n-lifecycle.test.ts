import { afterEach, expect, it, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { nextTick } from 'vue'
import { i18n, setLocale } from '@/i18n'
import { displayMessage, errorDescriptor, message, MessageError } from '@/platform/messages'
import { queueMessages, transferDescriptor, transferMessage } from '@/platform/transferErrors'
import { useFormatters } from '@/composables/useFormatters'
import LoginPage from '@/pages/auth/LoginPage.vue'
import RegisterPage from '@/pages/auth/RegisterPage.vue'
import ForgotPasswordPage from '@/pages/auth/ForgotPasswordPage.vue'
import DesktopSettingsPanel from '@/components/layout/DesktopSettingsPanel.vue'
import TransferQueue from '@/components/file/TransferQueue.vue'
import NotificationsPage from '@/pages/NotificationsPage.vue'
import OnlyOfficeEditor from '@/components/file/OnlyOfficeEditor.vue'

vi.mock('@/stores/auth', () => ({ useAuthStore: () => ({ login: vi.fn(), register: vi.fn() }) }))
vi.mock('vue-router', () => ({ useRouter: () => ({ push: vi.fn() }) }))
vi.mock('@/api/desktopSettings', async original => ({
  ...await original<object>(), isDesktopSettingsRuntime: () => true,
  getDesktopSettings: async () => ({ proxyMode: 'system', maxConcurrentUploads: 3, maxConcurrentDownloads: 3 }),
}))
vi.mock('@/stores/transfer', () => ({ useTransferStore: () => ({
  activeCount: 0, allDone: true, uploadTasks: [], downloadTasks: [],
  queue: { tasks: [{ id: 'audit', rootNodeId: 'n', nodes: [{ id: 'n', status: 'error' }] }] },
  visibleTasks: [{ id: 'audit', rootNodeId: 'n', nodes: [{ id: 'n', status: 'error' }] }],
  activeTab: 'upload', isOpen: true, initialize: vi.fn(),
}) }))
vi.mock('@/stores/upload', () => ({ useUploadStore: () => ({ queue: [], isOpen: true }) }))
vi.mock('@/api/desktopTransfer', () => ({ isDesktopTransferRuntime: () => true }))
vi.mock('@/api/notifications', () => ({ listNotifications: async () => ({ data: { data: { records: [], total: 0 } } }) }))
vi.mock('@/platform/officeScript', () => ({ loadOfficeScript: async () => { throw new Error('PRIVATE_DIAGNOSTIC') } }))

const wrappers: ReturnType<typeof mount>[] = []
function render(component: Parameters<typeof mount>[0], options: Record<string, unknown> = {}) {
  const wrapper = mount(component, { ...options, global: {
    plugins: [i18n], stubs: { RouterLink: true, Transition: false,
      TransferNodeRow: { props: ['statusLabel'], template: '<span data-audit="status">{{ statusLabel.error }}</span>' },
    },
  } })
  wrappers.push(wrapper)
  return wrapper
}
afterEach(() => wrappers.splice(0).forEach(wrapper => wrapper.unmount()))

it('keeps legacy queue codes immutable and translates when displayed after either language switch', async () => {
  const queue = { tasks: [{ nodes: [{ error: 'DISK_FULL' }] }] }
  for (const locale of ['en-US', 'zh-Hans', 'en-US']) {
    await setLocale(locale)
    expect(queueMessages(queue)).toBe(queue)
    expect(queue.tasks[0]!.nodes[0]!.error).toBe('DISK_FULL')
    expect(transferMessage('DISK_FULL')).not.toBe('DISK_FULL')
    expect(transferMessage('PRIVATE_DIAGNOSTIC')).toBe(i18n.global.t('error.internal'))
    expect(transferMessage('SESSION_CHANGED')).toBe('')
  }
})

it('preserves structured API parameters and rejects arbitrary exception messages', async () => {
  const failure = { code: 'HTTP_400', messageKey: 'inspection.actor', messageParams: { id: 12 } }
  const descriptor = transferDescriptor(failure.code, failure)
  const error = new MessageError(descriptor)
  expect(errorDescriptor({ response: { data: { messageKey: 42 } } })).toEqual(message('error.internal'))
  expect(errorDescriptor(error)).toEqual(descriptor)
  expect(errorDescriptor({ response: { data: { code: 400, messageKey: 'inspection.actor', messageParams: { id: 12 } } } })).toEqual({ code: 400, messageKey: 'inspection.actor', messageParams: { id: 12 } })
  for (const locale of ['en-US', 'zh-Hans']) {
    await setLocale(locale)
    expect(displayMessage(descriptor)).toBe(i18n.global.t('inspection.actor', { id: 12 }))
    expect(displayMessage(errorDescriptor(new Error('PRIVATE_DIAGNOSTIC')))).not.toContain('PRIVATE_DIAGNOSTIC')
    expect(displayMessage(message('inspection.actor', { id: 12 }))).toContain('12')
  }
})

it.each([LoginPage, RegisterPage, ForgotPasswordPage])('localizes untouched required fields and existing validation in both directions', async component => {
  await setLocale('zh-Hans')
  const wrapper = render(component)
  await wrapper.get('form').trigger('submit')
  await vi.waitFor(() => expect(wrapper.findAll('.o-input__error').length).toBeGreaterThan(0))
  const chinese = wrapper.findAll('.o-input__error').map(node => node.text())
  expect(chinese.join()).not.toContain('Required')
  await setLocale('en-US'); await flushPromises()
  await vi.waitFor(() => expect(wrapper.findAll('.o-input__error').map(node => node.text())).not.toEqual(chinese))
  expect(wrapper.findAll('.o-input__error').map(node => node.text()).join()).not.toMatch(/\p{Script=Han}/u)
  await setLocale('zh-Hans'); await flushPromises()
  await vi.waitFor(() => expect(wrapper.findAll('.o-input__error').map(node => node.text())).toEqual(chinese))
})

it('updates already mounted proxy options, transfer states and notification filters', async () => {
  await setLocale('en-US')
  const settings = render(DesktopSettingsPanel), queue = render(TransferQueue), notifications = render(NotificationsPage)
  await flushPromises()
  for (const locale of ['zh-Hans', 'en-US']) {
    await setLocale(locale); await nextTick()
    expect(settings.findAll('.proxy-mode__item').map(node => node.text())).toContain(i18n.global.t('desktop.desktopsettings.manualProxy'))
    expect(queue.get('[data-audit="status"]').text()).toBe(i18n.global.t('commonUi.transfer.fail'))
    expect(notifications.findAll('option').map(node => node.text())).toContain(i18n.global.t('notificationUi.notifications.allTypes'))
  }
})

it('keeps Office failures semantic and uses the application locale for numbers and English quantities', async () => {
  await setLocale('en-US')
  const wrapper = render(OnlyOfficeEditor, { props: { officeConfig: { documentServerUrl: 'http://127.0.0.1:1', config: {} } } })
  await flushPromises()
  await setLocale('zh-Hans'); await nextTick()
  expect(wrapper.text()).toContain(i18n.global.t('file.onlyofficeeditor.onlyofficeFailedToLoad'))
  expect(wrapper.text()).not.toContain('PRIVATE_DIAGNOSTIC')
  await setLocale('en-US')
  expect(i18n.global.t('ui.minutesAgo', { count: 1 })).toBe('1 minute ago')
  expect(i18n.global.t('ui.minutesAgo', { count: 2 })).toBe('2 minutes ago')
  expect(useFormatters().formatNumber(12345.5, 1)).toBe('12,345.5')
  expect(useFormatters().formatSize(1024)).toBe('1 KiB')
  expect(useFormatters().formatSize(-1)).toBe('0 B')
  expect(useFormatters().formatSize(Number.NaN)).toBe('0 B')
  expect(i18n.global.t('teamSettings.ui.pendingInvites', { count: 1 })).toBe('1 pending invitation')
  expect(i18n.global.t('teamSettings.ui.pendingInvites', { count: 2 })).toBe('2 pending invitations')
})

it('revalidates format, length and cross-field errors while the registration form stays mounted', async () => {
  await setLocale('zh-Hans')
  const wrapper = render(RegisterPage)
  const fields = wrapper.findAll('input')
  for (const [index, value] of ['x'.repeat(21), 'invalid-email', 'abc', '123', 'different'].entries()) await fields[index]!.setValue(value)
  await wrapper.get('form').trigger('submit')
  for (const locale of ['zh-Hans', 'en-US', 'zh-Hans']) {
    await setLocale(locale)
    await vi.waitFor(() => {
      const text = wrapper.findAll('.o-input__error').map(node => node.text()).join(' ')
      for (const key of ['usernameMax', 'emailInvalid', 'codeSixDigits', 'passwordMin', 'passwordMismatch']) expect(text).toContain(i18n.global.t('validation.' + key))
      expect(text).not.toContain('Required')
    })
  }
})
