import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { spawnSync } from 'node:child_process'

const root = path.resolve(import.meta.dirname, '../..')
const state = JSON.parse(fs.readFileSync(path.join(root, 'test-results/i18n-live-environment.json'), 'utf8'))
if (fs.readFileSync(path.join(state.work, '.i18n-owner'), 'utf8') !== state.id) throw new Error('I18N_ENVIRONMENT_NOT_OWNED')
const read = name => Object.fromEntries(fs.readFileSync(path.join(state.work, 'config/env-files', name + '.env'), 'utf8')
  .split(/\r?\n/).filter(line => line && !line.startsWith('#') && line.includes('=')).map(line => {
    const at = line.indexOf('='); return [line.slice(0, at), line.slice(at + 1)]
  }))
const config = JSON.parse(fs.readFileSync(path.join(state.work, 'local.compose.json'), 'utf8'))
const port = (service, target) => config.services[service].ports.find(item => target === undefined || Number(item.target) === target).published
const targets = process.argv.slice(2)
const env = { ...process.env, ...read('database'),
  BCD_I18N_RUN: '1', E2E_USE_DOCKER: '1', E2E_BASE_URL: `http://127.0.0.1:${state.frontend}`, E2E_FRONTEND_URL: `http://127.0.0.1:${state.frontend}`, E2E_BACKEND_URL: `http://127.0.0.1:${state.backend}`,
  E2E_MAILPIT_URL: `http://127.0.0.1:${port('mailpit', 8025)}`, E2E_POSTGRES_PORT: String(port('postgres')),
  ONLYOFFICE_JWT_SECRET: config.services['onlyoffice-documentserver'].environment.JWT_SECRET,
  E2E_ONLYOFFICE: '1', E2E_ONLYOFFICE_URL: `http://127.0.0.1:${state.office}`,
  PLAYWRIGHT_JUNIT_OUTPUT_FILE: path.join(root, targets.length ? 'test-results/web/i18n-full-junit.xml' : 'test-results/web/i18n-live-junit.xml'),
  BCD_E2E_TEST_PASSWORD: crypto.randomBytes(24).toString('base64url') + 'aA1!', BCD_TEST_RUN_ID: state.id,
}
const result = spawnSync(process.execPath, [
  path.join(root, 'frontend/node_modules/@playwright/test/cli.js'), 'test', ...(targets.length ? targets : ['e2e/i18n-live.e2e.ts', '--project', 'core']), '--workers', '1', '--reporter', 'line,junit',
], { cwd: path.join(root, 'frontend'), env, stdio: 'inherit' })
process.exitCode = result.status ?? 1
