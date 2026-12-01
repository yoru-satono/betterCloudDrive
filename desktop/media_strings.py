"""Native player message adapter; translations live in locale resources."""
from native_i18n import text

KEYS = {'play': 'media.controls.play', 'pause': 'media.controls.pause', 'volume': 'media.controls.volume', 'fullscreen': 'media.controls.fullscreen', 'retry': 'media.controls.retry', 'loading': 'media.controls.loading', 'MEDIA_FORBIDDEN': 'media.errors.mediaForbidden', 'MEDIA_CHANGED': 'media.errors.mediaChanged', 'MEDIA_NETWORK_ERROR': 'media.errors.mediaNetworkError', 'MEDIA_INVALID_RANGE': 'media.errors.mediaInvalidRange', 'MEDIA_FORMAT_ERROR': 'media.errors.mediaFormatError', 'INVALID_MEDIA': 'media.errors.invalidMedia'}

def message(code, locale="en-US"):
    return text(KEYS.get(code, KEYS["MEDIA_NETWORK_ERROR"]), locale)
