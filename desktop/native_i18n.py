"""Native UI resources and profile-scoped, credential-free locale preference."""
import json
import os
from pathlib import Path
import tempfile

SUPPORTED = ('en-US', 'zh-Hans')
RESOURCE_ROOT = Path(__file__).parent / 'locales'
CATALOGS = {locale: json.loads((RESOURCE_ROOT / f'{locale}.json').read_text(encoding='utf-8')) for locale in SUPPORTED}


def normalize_locale(value):
    value = str(value or '').replace('_', '-').lower()
    return 'zh-Hans' if value.startswith('zh') else 'en-US'


def system_locale():
    from PySide6.QtCore import QLocale
    return normalize_locale(QLocale.system().name())


def text(key, locale=None):
    return CATALOGS[normalize_locale(locale or system_locale())].get(key, CATALOGS['en-US']['desktop.startup.failed'])


def profile_path(args):
    return (args.profile or Path(os.environ.get('LOCALAPPDATA', str(Path.home() / '.local/share'))) / 'BetterCloudDriveQt').resolve()


class LocaleState:
    def __init__(self, profile=None):
        self.profile = None
        self.locale = system_locale()
        # Reading before taking the instance lock must never create or modify a profile.
        if profile is not None and (profile / '.bcd-qt-desktop').is_file():
            try:
                path = profile / 'locale.json'
                if not path.is_symlink() and path.stat().st_size <= 256:
                    value = json.loads(path.read_text(encoding='utf-8')).get('locale')
                    if value in SUPPORTED:
                        self.locale = value
            except (OSError, ValueError, TypeError, AttributeError):
                pass  # Invalid device preference falls back to the system language.

    def bind(self, profile):
        """Called only after prepare_host owns the profile's instance lock."""
        self.profile = profile

    def set(self, value):
        if value not in SUPPORTED:
            from network import DesktopError
            raise DesktopError('INVALID_LOCALE')
        if self.profile is not None:
            temporary = None
            try:
                with tempfile.NamedTemporaryFile(mode='w', encoding='utf-8', dir=self.profile, prefix='.locale-', delete=False) as stream:
                    temporary = Path(stream.name)
                    json.dump({'locale': value}, stream)
                    stream.flush()
                    os.fsync(stream.fileno())
                os.replace(temporary, self.profile / 'locale.json')
            except OSError:
                from network import DesktopError
                raise DesktopError('LOCALE_SAVE_FAILED') from None
            finally:
                if temporary is not None:
                    temporary.unlink(missing_ok=True)
        self.locale = value
        return {'locale': value}
