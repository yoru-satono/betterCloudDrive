import { i18n, locale } from '@/i18n'

export function useFormatters() {
  function formatSize(bytes: number | null | undefined): string {
    if (bytes == null || !Number.isFinite(bytes) || bytes <= 0) return '0 B'
    const k = 1024
    const units = ['B', 'KiB', 'MiB', 'GiB', 'TiB', 'PiB', 'EiB']
    const i = Math.min(units.length - 1, Math.max(0, Math.floor(Math.log(bytes) / Math.log(k))))
    return `${formatNumber(bytes / Math.pow(k, i), 1)} ${units[i]}`
  }

  function formatDate(dateStr: string | null | undefined): string {
    if (!dateStr) return '-'
    const d = new Date(dateStr)
    if (!Number.isFinite(d.getTime())) return '-'
    const now = new Date()
    const diff = (now.getTime() - d.getTime()) / 1000
    if (diff < 60) return i18n.global.t('ui.justNow') as string
    if (diff < 3600) return i18n.global.t('ui.minutesAgo', { count: Math.floor(diff / 60) }) as string
    if (diff < 86400) return i18n.global.t('ui.hoursAgo', { count: Math.floor(diff / 3600) }) as string
    if (diff < 604800) return i18n.global.t('ui.daysAgo', { count: Math.floor(diff / 86400) }) as string
    return d.toLocaleDateString(locale.value, { year: 'numeric', month: 'short', day: 'numeric' })
  }

  function formatDateFull(dateStr: string | null | undefined): string {
    if (!dateStr) return '-'
    const date = new Date(dateStr)
    return Number.isFinite(date.getTime()) ? date.toLocaleString(locale.value) : '-'
  }

  function formatNumber(value: number, maximumFractionDigits = 0, minimumFractionDigits = 0): string {
    return new Intl.NumberFormat(locale.value, { maximumFractionDigits, minimumFractionDigits }).format(value)
  }

  function formatPercent(used: number, total: number): string {
    if (!total) return '0%'
    return `${formatNumber(Math.min(100, Math.round((used / total) * 100)))}%`
  }

  return { formatSize, formatDate, formatDateFull, formatPercent, formatNumber }
}
