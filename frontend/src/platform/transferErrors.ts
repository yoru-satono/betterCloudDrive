import { i18n, type MessageParams } from '@/i18n'
import { displayMessage, type MessageDescriptor } from './messages'

const messages: Record<string, string> = {
  "RESULT_UNCERTAIN": "desktopTransfer.errors.resultUncertain",
  "NETWORK_RETRY_EXHAUSTED": "desktopTransfer.errors.networkRetryExhausted",
  "UPLOAD_SESSION_UNAVAILABLE": "desktopTransfer.errors.uploadSessionUnavailable",
  "DISK_FULL": "desktopTransfer.errors.diskFull",
  "STATE_WRITE_FAILED": "desktopTransfer.errors.stateWriteFailed",
  "SETTINGS_SAVE_FAILED": "desktopTransfer.errors.settingsSaveFailed",
  "HTTP_407": "desktopTransfer.errors.http407",
  "INVALID_TARGET": "desktopTransfer.errors.invalidTarget",
  "TARGET_EXISTS": "desktopTransfer.errors.targetExists",
  "SOURCE_CHANGED": "desktopTransfer.errors.sourceChanged",
  "REMOTE_CHANGED": "desktopTransfer.errors.remoteChanged",
  "PERMISSION_DENIED": "desktopTransfer.errors.permissionDenied",
  "INVALID_RANGE": "desktopTransfer.errors.invalidRange",
  "DOWNLOAD_CHECKSUM_MISMATCH": "desktopTransfer.errors.downloadChecksumMismatch",
  "FILE_UNAVAILABLE": "desktopTransfer.errors.fileUnavailable",
  "PARENT_NOT_READY": "desktopTransfer.errors.parentNotReady",
  "REMOTE_CANCEL_FAILED": "desktopTransfer.errors.remoteCancelFailed",
  "CANCEL_CLEANUP_FAILED": "desktopTransfer.errors.cancelCleanupFailed"
}
const categories: Record<string, string> = {
  API_400: 'error.badRequest',
  API_401: 'error.unauthorized',
  API_401001: 'error.tokenExpired',
  API_401002: 'error.tokenBlacklisted',
  API_401003: 'error.invalidCredentials',
  API_401004: 'error.accountDisabled',
  API_403: 'error.forbidden',
  API_404: 'error.notFound',
  API_404001: 'error.fileNotFound',
  API_405: 'error.methodNotAllowed',
  API_409: 'error.conflict',
  API_409001: 'error.fileNameConflict',
  API_409002: 'error.tagNameConflict',
  API_409003: 'error.versionDeleteConflict',
  API_429: 'error.rateLimited',
  API_419001: 'error.storageQuotaExceeded',
  API_419002: 'error.invalidShareCode',
  API_419003: 'error.sharePasswordRequired',
  API_419004: 'error.shareExpired',
  API_419005: 'error.shareVisitLimit',
  API_419006: 'error.chunkUploadInvalid',
  API_419007: 'error.chunkMd5Mismatch',
  API_419016: 'error.fileMd5Mismatch',
  API_419008: 'error.fileTooLarge',
  API_419009: 'error.versionLimitReached',
  API_419011: 'error.emailVerificationFailed',
  API_419012: 'error.emailCodeExpired',
  API_419013: 'error.emailCodeMismatch',
  API_419014: 'error.passwordResetFailed',
  API_419015: 'error.folderDownloadLimitExceeded',
  API_419017: 'error.uploadSizeMismatch',
  API_500: 'error.internal',
  API_500001: 'error.storageError',
  API_500002: 'error.uploadFailed',
  API_500003: 'error.downloadFailed',

  AUTH_EXPIRED: 'error.unauthorized', AUTH_REQUIRED: 'error.unauthorized', INVALID_ACCOUNT: 'error.unauthorized',
  API_SCOPE_DENIED: 'error.forbidden', INVALID_API_BASE: 'nativeUi.invalidAddress', INVALID_WEB_BASE: 'nativeUi.invalidAddress',
  INVALID_PROXY: 'nativeUi.invalidProxy', INVALID_CONCURRENCY: 'nativeUi.invalidSettings', INVALID_RATE_LIMIT: 'nativeUi.invalidSettings',
  INVALID_DOWNLOAD_DIRECTORY: 'desktopTransfer.errors.invalidTarget', INVALID_SOURCE: 'desktopTransfer.errors.sourceChanged',
  DUPLICATE_SOURCE: 'nativeUi.duplicateSource', NO_FILES: 'nativeUi.noFiles', INVALID_LOCALE: 'nativeUi.invalidSettings',
  LOCALE_SAVE_FAILED: 'desktopTransfer.errors.settingsSaveFailed', COMMAND_TIMEOUT: 'nativeUi.timeout',
  BRIDGE_NOT_READY: 'nativeUi.unavailable', CONNECTION_NOT_CONFIRMED: 'nativeUi.unavailable', NATIVE_SYNC_FAILED: 'nativeUi.unavailable',
  DESKTOP_UNAVAILABLE: 'nativeUi.unavailable', DOWNLOAD_INCOMPLETE: 'nativeUi.incomplete',
  INVALID_DOWNLOAD_RESPONSE: 'nativeUi.invalidResponse', INVALID_DOWNLOAD_SIZE: 'nativeUi.invalidResponse',
  INVALID_DOWNLOAD_TREE: 'nativeUi.invalidResponse', INVALID_UPLOAD_STATUS: 'nativeUi.invalidResponse',
  INVALID_API_RESPONSE: 'nativeUi.invalidResponse', INVALID_LOCAL_STATE: 'nativeUi.invalidState',
  TASK_NOT_FOUND: 'nativeUi.taskMissing', ENGINE_CLOSED: 'nativeUi.unavailable', TRANSFER_IO_FAILED: 'nativeUi.ioFailed',
  COMMAND_FAILED: 'error.internal', INVALID_COMMAND: 'error.internal', UNKNOWN_COMMAND: 'error.internal',
  INVALID_DRAG_REGION: 'error.internal', INVALID_THEME: 'nativeUi.invalidSettings', WEBCHANNEL_RESOURCE_MISSING: 'nativeUi.unavailable',
  VIDEO_OPEN_FAILED: 'file.preview.thisFileCannotBePreviewedAtTheMoment', INVALID_MEDIA: 'file.preview.thisFileCannotBePreviewedAtTheMoment',
}
export interface NativeFailure { code: string; messageKey?: string; messageParams?: MessageParams }
export function transferDescriptor(code: string, failure?: NativeFailure | null): MessageDescriptor {
  if (failure?.code === code && failure.messageKey && i18n.global.te(failure.messageKey, i18n.global.locale.value)) {
    return { code, messageKey: failure.messageKey, messageParams: failure.messageParams }
  }
  const http = /^HTTP_(\d+)$/.exec(code)
  const key = messages[code] || categories[code] || (http ? ({
    '401': 'error.unauthorized', '403': 'error.forbidden', '404': 'error.notFound', '410': 'error.notFound',
    '429': 'error.rateLimited', '407': 'desktopTransfer.errors.http407',
  } as Record<string, string>)[http[1]!] || 'nativeUi.serverError' : 'error.internal')
  return { code, messageKey: key }
}
export function transferMessage(code: string, failure?: NativeFailure | null) {
  return ['SESSION_CHANGED', 'MEDIA_SUPERSEDED'].includes(code) ? '' : displayMessage(transferDescriptor(code, failure))
}
// Keep transport state language independent, including older persisted code-only queues.
export function queueMessages<T>(value: T): T { return value }
