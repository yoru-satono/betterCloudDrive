import enStartup from './locales/startup/en-US.json'
import zhStartup from './locales/startup/zh-Hans.json'
import './style.css'
import 'vue-sonner/style.css'
import { initializeDesktop } from './platform/desktop'
import { getApiBaseUrl } from './config/runtime'
async function bootstrap() {
  await initializeDesktop(getApiBaseUrl())
  const { mountApplication } = await import('./bootstrap')
  await mountApplication()
}
void bootstrap().catch(() => {
  const root = document.querySelector('#app')
  if (root) {
    let selected = window.__BCD_RUNTIME__?.locale || navigator.language
    try { selected = localStorage.getItem('preferredLocale') || selected } catch { /* Device storage may be unavailable. */ }
    root.textContent = (selected?.startsWith('zh') ? zhStartup : enStartup).failed
  }
})
