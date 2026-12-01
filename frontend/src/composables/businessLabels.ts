import { i18n } from '@/i18n'

export function businessLabel(group: 'actions' | 'targets' | 'tasks' | 'statuses' | 'categories', code: string | null | undefined) {
  const extra: Record<string, string> = {
    OPEN: 'admin.deadLetter.open', REPLAYED: 'admin.deadLetter.replayedStatus', DISCARDED: 'admin.deadLetter.discardedStatus',
    'invalid-payload': 'admin.deadLetter.invalidPayload', 'missing-record': 'admin.deadLetter.missingRecord',
    'delivery-exhausted': 'admin.deadLetter.deliveryExhausted', unknown: 'admin.deadLetter.unknown',
  }
  const key = ((group === 'statuses' || group === 'categories') && code && extra[code]) || `businessLabels.${group}.${code?.toLowerCase().replace(/_([a-z])/g, (_, letter: string) => letter.toUpperCase())}`
  return i18n.global.te(key, i18n.global.locale.value) ? i18n.global.t(key) : i18n.global.t(
    group === 'actions' ? 'nativeUi.unknownAction' : group === 'statuses' ? 'nativeUi.unknownStatus' : 'nativeUi.unknownType',
  )
}
