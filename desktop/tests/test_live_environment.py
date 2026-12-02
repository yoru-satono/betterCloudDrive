"""Isolation must preserve image sharing between build and init services."""
import importlib.util
from pathlib import Path


def test_isolated_compose_init_uses_the_built_image():
    path = Path(__file__).resolve().parents[2] / 'scripts/i18n-live-environment.py'
    spec = importlib.util.spec_from_file_location('live_environment', path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    config = {'services': {
        'backend-log-init': {'image': 'backend:local'},
        'backend': {'image': 'backend:local', 'build': {'context': 'backend'}},
        'frontend': {'image': 'frontend:local', 'build': {'context': 'frontend'}},
        'postgres': {'image': 'postgres:18.4-alpine'},
    }}
    module.isolate_images(config, 'isolated-test')
    services = config['services']
    assert services['backend-log-init']['image'] == services['backend']['image'] == 'isolated-test-backend'
    assert services['frontend']['image'] == 'isolated-test-frontend'
    assert services['postgres']['image'] == 'postgres:18.4-alpine'
