"""Owned, temporary Compose environment for i18n integration; never logs secrets."""
import argparse
import importlib.util
import json
from pathlib import Path
import secrets
import signal
import socket
import shutil
import subprocess
import tempfile
import time

ROOT = Path(__file__).resolve().parents[1]
STATE = ROOT / 'test-results/i18n-live-environment.json'


def run(command, cwd, capture=False):
    result = subprocess.run(command, cwd=cwd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, encoding='utf-8', errors='replace')
    if result.returncode:
        # Commands may contain resolved credentials in their diagnostics. Return only a code.
        raise RuntimeError('I18N_ENVIRONMENT_COMMAND_FAILED:' + str(result.returncode))
    return result.stdout if capture else None


def copy_source(source, destination):
    shutil.copytree(source, destination, dirs_exist_ok=True,
                    ignore=shutil.ignore_patterns('node_modules', 'target', 'dist', 'build', '.gradle', '.venv', '*.env', '.env*', '.auth', 'test-results', 'coverage', 'playwright-report'))


def isolate_images(config, project):
    """Keep shared build images shared after assigning run-specific names."""
    images = {service["image"]: project + "-" + name
              for name, service in config["services"].items()
              if "build" in service and "image" in service}
    for service in config["services"].values():
        if service.get("image") in images:
            service["image"] = images[service["image"]]


def main():
    def interrupted(_signum, _frame):
        raise KeyboardInterrupt
    signal.signal(signal.SIGTERM, interrupted)
    mode = argparse.ArgumentParser()
    mode.add_argument('action', choices=['start', 'web', 'status', 'test', 'stop'])
    mode.add_argument('--full', action='store_true')
    options = mode.parse_args()
    action = options.action
    if action == 'start':
        if STATE.exists():
            raise RuntimeError('I18N_ENVIRONMENT_ALREADY_EXISTS')
        identity = secrets.token_hex(5)
        work = Path(tempfile.mkdtemp(prefix='bcd-i18n-'))
        (work / '.i18n-owner').write_text(identity)
        try:
            for name in ['backend', 'frontend', 'config', 'observability']:
                copy_source(ROOT / name, work / name)
            shutil.copy2(ROOT / 'docker-compose.yml', work / 'docker-compose.yml')
            shutil.copy2(ROOT / '.env.example', work / '.env.example')
            spec = importlib.util.spec_from_file_location('i18n_env_initializer', ROOT / 'warehouse/init_local_env.py')
            module = importlib.util.module_from_spec(spec)
            spec.loader.exec_module(module)
            module.ROOT, module.CONFIG = work, work / 'config/env-files'
            module.main()
            envfile = work / '.env'
            lines = envfile.read_text().splitlines()
            allocated = set()
            replaced = []
            for line in lines:
                if line.startswith('HOST_'):
                    while True:
                        with socket.socket() as probe:
                            probe.bind(('127.0.0.1', 0))
                            port = probe.getsockname()[1]
                        if port not in allocated:
                            allocated.add(port)
                            break
                    line = line.split('=', 1)[0] + '=' + str(port)
                replaced.append(line)
            envfile.write_text('\n'.join(replaced) + '\n')
            config = json.loads(run(['docker', 'compose', '-f', 'docker-compose.yml', 'config', '--format', 'json'], work, capture=True))
            project = 'bcd_i18n_' + identity
            config['name'] = project
            isolate_images(config, project)
            for name, service in config['services'].items():
                service['container_name'] = project + '-' + name
                service['restart'] = 'no'
                for published in service.get('ports', []):
                    published['host_ip'] = '127.0.0.1'
            for kind in ['volumes', 'networks']:
                for name, value in config.get(kind, {}).items():
                    value['name'] = project + '_' + name
            frontport = next(p['published'] for p in config['services']['frontend']['ports'])
            backport = next(p['published'] for p in config['services']['backend']['ports'])
            officeport = next(p['published'] for p in config['services']['onlyoffice-documentserver']['ports'])
            config['services']['backend']['environment']['APP_PUBLIC_URL'] = 'http://127.0.0.1:' + str(frontport)
            config['services']['backend']['environment']['ONLYOFFICE_PUBLIC_URL'] = 'http://127.0.0.1:' + str(officeport)
            config['services']['grafana']['environment']['GF_SERVER_ROOT_URL'] = 'http://127.0.0.1:' + str(frontport) + '/grafana/'
            compose = work / 'local.compose.json'
            compose.write_text(json.dumps(config), encoding='utf-8')
            STATE.parent.mkdir(exist_ok=True)
            STATE.write_text(json.dumps({'id': identity, 'project': project, 'work': str(work), 'frontend': int(frontport), 'backend': int(backport), 'office': int(officeport)}))
        except BaseException:
            resolved = work.resolve()
            if resolved.parent == Path(tempfile.gettempdir()).resolve() and not work.is_symlink() and (work / '.i18n-owner').read_text() == identity:
                shutil.rmtree(work)
            raise
    data = json.loads(STATE.read_text())
    work = Path(data['work']).resolve()
    if work.parent != Path(tempfile.gettempdir()).resolve() or not work.name.startswith('bcd-i18n-') or (work / '.i18n-owner').read_text() != data['id']:
        raise RuntimeError('I18N_ENVIRONMENT_NOT_OWNED')
    command = ['docker', 'compose', '-p', data['project'], '-f', str(work / 'local.compose.json')]
    if action == 'start':
        run(command + ['up', '-d', '--build', 'backend', 'grafana', 'onlyoffice-documentserver'], work)
    elif action == 'web':
        copy_source(ROOT / 'frontend', work / 'frontend')
        run(command + ['up', '-d', '--no-deps', '--build', 'frontend'], work)
    elif action == 'test':
        temporary = work / 'functional.compose.json'
        config = json.loads((work / 'local.compose.json').read_text())
        for category in ['DEFAULT', 'AUTH', 'UPLOAD', 'UPLOAD_CHUNK']:
            config['services']['backend']['environment']['DRIVE_RATE_LIMIT_' + category + '_PERMITS'] = '10000'
            config['services']['backend']['environment']['DRIVE_RATE_LIMIT_' + category + '_PERIOD_SECONDS'] = '1'
        temporary.write_text(json.dumps(config), encoding='utf-8')
        functional = ['docker', 'compose', '-p', data['project'], '-f', str(temporary)]
        def healthy_backend():
            deadline = time.monotonic() + 120
            while time.monotonic() < deadline:
                status = run(['docker', 'inspect', data['project'] + '-backend', '--format', '{{.State.Health.Status}}'], work, capture=True).strip()
                if status == 'healthy':
                    return
                time.sleep(1)
            raise RuntimeError('I18N_BACKEND_NOT_HEALTHY')
        try:
            run(functional + ['up', '-d', '--no-deps', '--force-recreate', 'backend'], work)
            healthy_backend()
            run(command + ['restart', 'frontend'], work)
            args = ['--project', 'core', '--project', 'office'] if options.full else []
            result = subprocess.run(['node', str(ROOT / 'frontend/scripts/run-i18n-live.mjs'), *args], cwd=ROOT)
            if result.returncode:
                raise RuntimeError('I18N_BROWSER_CHECK_FAILED')
        finally:
            run(command + ['up', '-d', '--no-deps', '--force-recreate', 'backend'], work)
            healthy_backend()
            run(command + ['restart', 'frontend'], work)
            temporary.unlink(missing_ok=True)
            print('Functional-test rate limits restored', flush=True)
    elif action == 'status':
        records = run(command + ['ps', '--format', 'json'], work, capture=True)
        rows = [json.loads(row) for row in records.splitlines() if row]
        print(json.dumps([{'service': row['Service'], 'state': row['State'], 'health': row.get('Health')} for row in rows]))
    elif action == 'stop':
        run(command + ['down', '--volumes', '--remove-orphans', '--rmi', 'local'], work)
        shutil.rmtree(work)
        STATE.unlink()
    print('I18N environment action completed:', action)


if __name__ == '__main__':
    main()
