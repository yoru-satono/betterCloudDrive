import { toast } from 'vue-sonner'
import { i18n, type MessageParams } from '@/i18n'

export interface MessageDescriptor {
  code?: string | number
  messageKey: string
  messageParams?: MessageParams
}
export type DisplayMessage = MessageDescriptor | string | null | undefined
export const message = (messageKey: string, messageParams?: MessageParams, code?: string | number): MessageDescriptor => ({ code, messageKey, messageParams })
export function displayMessage(value: DisplayMessage, fallback = 'error.internal'): string {
  const key = typeof value === 'string' ? value : value?.messageKey
  return typeof key === 'string' && i18n.global.te(key, i18n.global.locale.value)
    ? i18n.global.t(key!, typeof value === 'object' ? value?.messageParams || {} : {})
    : i18n.global.t(fallback)
}
export class MessageError extends Error {
  readonly descriptor: MessageDescriptor
  constructor(descriptor: MessageDescriptor) { super(String(descriptor.code || descriptor.messageKey)); this.descriptor = descriptor }
}
export function errorDescriptor(error: unknown, fallback = 'error.internal'): MessageDescriptor {
  if (error instanceof MessageError) return error.descriptor
  const data = (error as { response?: { data?: { code?: string | number; messageKey?: string; messageParams?: MessageParams } } })?.response?.data
  return typeof data?.messageKey === 'string' ? message(data.messageKey, data.messageParams, data.code) : message(fallback)
}
export function errorMessage(error: unknown, fallback = 'error.internal'): string {
  return isSilentError(error) ? '' : displayMessage(errorDescriptor(error, fallback), fallback)
}
export const isSilentError = (error: unknown) => ['SESSION_CHANGED', 'MEDIA_SUPERSEDED'].includes(
  error instanceof MessageError ? String(error.descriptor.code || '') : (error as { message?: string })?.message || '',
)

export function notifyError(error: unknown, fallback = 'error.internal') {
  const text = errorMessage(error, fallback)
  if (text) toast.error(text)
}
