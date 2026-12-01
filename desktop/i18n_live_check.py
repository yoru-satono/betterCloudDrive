"""Real Qt/Vue i18n, session and transfer acceptance against the owned test stack."""
import json
import os
from pathlib import Path
import subprocess
import sys

from m1_check import M1Validation, AUTH
from validate import need


class I18nValidation(M1Validation):
    def sessions(self):
        result = super().sessions()
        for locale in ['zh-Hans', 'en-US', 'zh-Hans']:
            self.page.evaluate(AUTH + '.updateLocale(' + json.dumps(locale) + ')')
            current = self.page.evaluate('document.documentElement.lang')
            print('Locale acknowledgement:', locale, current, flush=True)
            need(current == locale, 'WEB_LOCALE_NOT_UPDATED')
            need(json.loads((self.out / 'profile/locale.json').read_text())['locale'] == locale, 'NATIVE_LOCALE_NOT_PERSISTED')
            self.page.command('Page.reload')
            self.page.wait("document.querySelector('#app')?.__vue_app__?.config.globalProperties.$pinia?._s.get('auth')?.initialized && location.hash.includes('/files')")
            need(self.page.evaluate('document.documentElement.lang') == locale, 'RELOADED_LOCALE_CHANGED')
        self.close_app()
        self.launch(expect_login=False, ready_expression="document.querySelector('#app')?.__vue_app__?.config.globalProperties.$pinia?._s.get('auth')?.initialized && location.hash.includes('/files')")
        need(self.page.evaluate('document.documentElement.lang') == 'zh-Hans', 'RESTARTED_LOCALE_CHANGED')
        need(self.page.invoke('desktop:diagnostics')['authenticated'], 'RESTARTED_SESSION_NOT_SYNCED')
        for locale in ['en-US', 'zh-Hans']:
            self.page.evaluate(AUTH + '.updateLocale(' + json.dumps(locale) + ')')
            pdf_result = self.pdf(inspect_locale=True)
            print("PDF control languages:", locale, pdf_result.get("toolbarLabels", []), flush=True)
            (self.out / 'pdf.png').replace(self.out / ('pdf-' + locale + '.png'))
        result['localeSwitchAndReload'] = True
        result['processRestartRestoresLocale'] = True
        result['pdfRendersInBothLocales'] = True
        return result


def main():
    root = Path(__file__).resolve().parent.parent
    state = json.loads((root / 'test-results/i18n-live-environment.json').read_text())
    work = Path(state['work'])
    need((work / '.i18n-owner').read_text() == state['id'], 'ENVIRONMENT_NOT_OWNED')
    config = json.loads((work / 'local.compose.json').read_text())
    mail_port = next(p['published'] for p in config['services']['mailpit']['ports'] if p['target'] == 8025)
    os.environ['BCD_TEST_MAILPIT_BASE'] = 'http://127.0.0.1:' + str(mail_port)
    os.environ['BCD_TEST_ENV_ROOT'] = str(work)
    web = work / 'qt-web'
    web.mkdir(exist_ok=True)
    copied = subprocess.run(['docker', 'cp', state['project'] + '-frontend:/usr/share/nginx/html/.', str(web)], capture_output=True)
    need(copied.returncode == 0, 'WEB_ARTIFACT_COPY_FAILED')
    return I18nValidation('http://127.0.0.1:' + str(state['backend']) + '/api/v1', False,
                          port=5196, debug_port=9228, offscreen=True, web_root=web).run()


if __name__ == '__main__':
    sys.exit(main())
