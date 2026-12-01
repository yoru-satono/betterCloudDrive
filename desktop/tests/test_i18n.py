import json
from types import SimpleNamespace

import pytest

from test_engine import system
from test_host import qt
from native_i18n import CATALOGS, LocaleState, text


def test_native_catalogs_are_complete_and_startup_messages_are_localized():
    assert CATALOGS['en-US'].keys() == CATALOGS['zh-Hans'].keys()
    assert all(CATALOGS[locale][key] for locale in CATALOGS for key in CATALOGS[locale])
    assert text('desktop.startup.lockedProfile', 'en-US') != text('desktop.startup.lockedProfile', 'zh-Hans')


def test_preference_never_writes_foreign_or_unlocked_profile(tmp_path, monkeypatch):
    monkeypatch.setattr('native_i18n.system_locale', lambda: 'en-US')
    (tmp_path / 'locale.json').write_text('{"locale":"zh-Hans"}')
    state = LocaleState(tmp_path)
    assert state.locale == 'en-US'
    state.set('en-US')
    assert json.loads((tmp_path / 'locale.json').read_text())['locale'] == 'zh-Hans'
    (tmp_path / '.bcd-qt-desktop').touch()
    assert LocaleState(tmp_path).locale == 'zh-Hans'


def test_preference_write_is_atomic_and_failure_retains_previous_language(tmp_path, monkeypatch):
    from network import DesktopError
    (tmp_path / '.bcd-qt-desktop').touch()
    state = LocaleState(tmp_path)
    state.bind(tmp_path)
    state.set('zh-Hans')
    monkeypatch.setattr('native_i18n.os.replace', lambda *_: (_ for _ in ()).throw(OSError()))
    with pytest.raises(DesktopError, match='LOCALE_SAVE_FAILED'):
        state.set('en-US')
    assert state.locale == 'zh-Hans'
    assert LocaleState(tmp_path).locale == 'zh-Hans'
    assert not list(tmp_path.glob('.locale-*'))


def test_locale_command_is_available_without_login_and_localizes_every_picker(system, qt, monkeypatch):
    from app import Bridge
    from PySide6.QtWidgets import QMainWindow, QFileDialog
    engine, _ = system
    window = QMainWindow()
    bridge = Bridge(window, engine, SimpleNamespace(debug_port=None))
    responses, captions = [], []
    bridge.response.connect(lambda value: responses.append(json.loads(value)))
    monkeypatch.setattr(QFileDialog, 'getExistingDirectory', lambda _, title: captions.append(title) or '')
    monkeypatch.setattr(QFileDialog, 'getOpenFileNames', lambda _, title, *args: (captions.append(title) or [], ''))
    monkeypatch.setattr(QFileDialog, 'getSaveFileName', lambda _, title, *args: (captions.append(title) or '', ''))
    try:
        for locale in ['en-US', 'zh-Hans', 'en-US']:
            bridge.dispatch(json.dumps({'id': 'locale', 'command': 'app:locale', 'args': {'locale': locale}}))
            assert responses[-1]['result'] == {'locale': locale}
            for command in ['choose_default_download_directory', 'upload_desktop_files', 'upload_desktop_folder', 'start_desktop_download_file']:
                bridge.dispatch(json.dumps({'id': command, 'command': command, 'args': {'request': {'fileName': 'audit'}}}))
            assert captions[-4:] == [text('desktop.picker.' + key, locale) for key in ['downloadDirectory', 'uploadFiles', 'uploadFolder', 'saveDownload']]
    finally:
        bridge.workers.shutdown(wait=True, cancel_futures=True)
        bridge.gateway.close()
        window.close()


def test_player_retranslates_loading_and_errors_without_restarting_media(qt):
    from media import PlayerWindow
    class Gateway:
        def revoke(self, *_): pass
    player = PlayerWindow(Gateway(), '', '', 'audit', locale='en-US')
    try:
        revision = player.source_revision
        player.retranslate('zh-Hans')
        assert player.source_revision == revision
        assert player.volume_label.text() == '音量'
        player.failure('MEDIA_FORBIDDEN')
        player.retranslate('en-US')
        assert 'Access denied' in player.message.text()
        player.loading('audit', 'zh-Hans')
        assert player.fullscreen_button.text() == '全屏'
        assert player.retry_button.text() == '重试'
    finally:
        player.close()


def test_native_http_errors_keep_semantic_parameters_without_natural_language():
    import httpx
    from network import envelope, DesktopError
    with pytest.raises(DesktopError) as result:
        envelope(httpx.Response(409, json={'code': 409001, 'messageKey': 'error.validation', 'messageParams': {'field': 'name'}}))
    assert str(result.value) == 'HTTP_409'
    assert result.value.descriptor == {'code': 'HTTP_409', 'messageKey': 'error.validation', 'messageParams': {'field': 'name'}}


def test_native_literal_checker_distinguishes_resources_and_user_text():
    from check_i18n import violations
    assert violations('box.setText("Untranslated error")') == [1]
    assert violations('QFileDialog.getOpenFileNames(window, "Choose files")') == [1]
    assert violations('box.setText(text("desktop.startup.failed"))') == []
    assert violations('raise StartupError("desktop.startup.invalidPorts")') == []


@pytest.mark.parametrize('locale', ['en-US', 'zh-Hans'])
def test_startup_failure_uses_saved_language_without_mounting_or_writing_profile(tmp_path, qt, monkeypatch, locale):
    import app
    profile = tmp_path / 'profile'
    profile.mkdir()
    (profile / '.bcd-qt-desktop').touch()
    (profile / 'locale.json').write_text(json.dumps({'locale': locale}), encoding='utf-8')
    before = {path.name: path.read_bytes() for path in profile.iterdir()}
    shown = []
    monkeypatch.setattr(app, 'create_application', lambda _: qt)
    monkeypatch.setattr(app.QMessageBox, 'critical', lambda _, title, body: shown.append((title, body)))
    monkeypatch.setattr(app.sys, 'argv', ['app.py', '--profile', str(profile), '--web-root', str(tmp_path / 'missing')])
    assert app.main() == 1
    assert shown == [(text('desktop.startup.title', locale), text('desktop.startup.pagesMissing', locale))]
    assert {path.name: path.read_bytes() for path in profile.iterdir()} == before
