"""Bounded native UI literal and resource-contract check; not general data-flow analysis."""
import ast
import json
from pathlib import Path


def violations(source):
    result = []
    for node in ast.walk(ast.parse(source)):
        if not isinstance(node, ast.Call):
            continue
        if isinstance(node.func, ast.Name) and node.func.id == 'StartupError':
            if node.args and isinstance(node.args[0], ast.Constant) and not str(node.args[0].value).startswith('desktop.startup.'):
                result.append(node.lineno)
        if not isinstance(node.func, ast.Attribute):
            continue
        positions = {'setText': [0], 'setToolTip': [0], 'setWindowTitle': [0],
                     'getExistingDirectory': [1], 'getOpenFileNames': [1], 'getSaveFileName': [1], 'critical': [1, 2]}
        for index in positions.get(node.func.attr, []):
            if index < len(node.args) and isinstance(node.args[index], ast.Constant):
                value = node.args[index].value
                if isinstance(value, str) and value and value != 'BetterCloudDrive' and any(c.isalpha() for c in value):
                    result.append(node.lineno)
    return sorted(set(result))


def check(root):
    catalogs = [json.loads((root / 'locales' / f'{locale}.json').read_text(encoding='utf-8')) for locale in ('en-US', 'zh-Hans')]
    if catalogs[0].keys() != catalogs[1].keys() or any(not value for catalog in catalogs for value in catalog.values()):
        raise ValueError('NATIVE_I18N_RESOURCE_CONTRACT')
    errors = {name: violations((root / name).read_text(encoding='utf-8')) for name in ('app.py', 'media.py')}
    if any(errors.values()):
        raise ValueError('NATIVE_I18N_LITERAL:' + repr(errors))


if __name__ == '__main__':
    check(Path(__file__).parent)
    print('Native UI resources and literal checks passed')
