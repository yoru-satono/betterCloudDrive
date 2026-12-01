import { expect, it } from 'vitest'
import { globSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { businessLabel } from '@/composables/businessLabels'
import { i18n, setLocale } from '@/i18n'
import { transferDescriptor } from '@/platform/transferErrors'

const root = path.resolve(process.cwd(), '..')
const sources = globSync('backend/**/src/main/**/*.java', { cwd: root }).map(file => ({ file, text: readFileSync(path.join(root, file), 'utf8') }))
it('maps the finite audit actions emitted by current backend call sites, preserving unknown fallbacks', async () => {
  const codes = new Set()
  for (const { text, file } of sources) {
    for (const match of text.matchAll(/(?:teamAuditService|operationLogService)\.(?:record|recordFailure|logSuccess)\(([^;]+)/gs)) {
      const code = match[1].match(/"([A-Z][A-Z_]+)"/)
      if (code) codes.add(code[1])
    }
    if (/TraceAuditFilter|OperationLogAspect/.test(file)) {
      const section = text.split(/private String (?:actionType|mapAction)\(/)[1]?.split(/private /)[0] || ''
      for (const match of section.matchAll(/return "([A-Z][A-Z_]+)"/g)) codes.add(match[1])
    }
  }
  expect(codes.size).toBeGreaterThan(35)
  for (const locale of ['en-US', 'zh-Hans']) {
    await setLocale(locale)
    for (const code of codes) expect(businessLabel('actions', code), code).not.toBe(i18n.global.t('nativeUi.unknownAction'))
    expect(businessLabel('actions', 'UNRECOGNIZED')).toBe(i18n.global.t('nativeUi.unknownAction'))
  }
})
it('resolves every stable native API category to a resource in both languages', async () => {
  const source = sources.find(value => value.file.endsWith('ApiCode.java')).text
  const codes = [...source.matchAll(/\w+\((\d+),/g)].map(match => match[1]).filter(code => code !== '200')
  for (const locale of ['en-US', 'zh-Hans']) {
    await setLocale(locale)
    for (const code of codes) expect(i18n.global.te(transferDescriptor('API_' + code).messageKey), code).toBe(true)
  }
})
