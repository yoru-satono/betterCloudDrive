import pytest

from PySide6.QtCore import QEvent, QPoint, QPointF, QRectF, Qt
from PySide6.QtGui import QMouseEvent
from PySide6.QtWidgets import QApplication, QWidget

from app import DesktopView
from test_host import qt


class Window(QWidget):
    def __init__(self):
        super().__init__()
        self.moves = []
        self.setGeometry(200, 100, 800, 600)

    def move(self, position):
        self.moves.append(QPoint(position))
        super().move(position)


@pytest.fixture
def view(qt):
    window = Window()
    view = DesktopView(window)
    view.setGeometry(0, 0, 800, 600)
    view.drag_regions = [QRectF(0, 0, 600, 36)]
    yield view, window
    view.deleteLater()
    window.deleteLater()
    qt.processEvents()


def mouse(widget, kind, point, *, buttons=Qt.MouseButton.NoButton, global_point=None):
    point = QPoint(*point)
    global_point = global_point or widget.mapToGlobal(point)
    button = Qt.MouseButton.NoButton if kind == QEvent.Type.MouseMove else Qt.MouseButton.LeftButton
    event = QMouseEvent(kind, QPointF(point), QPointF(global_point), button, buttons, Qt.KeyboardModifier.NoModifier)
    QApplication.sendEvent(widget, event)


@pytest.mark.parametrize("jitter", [0, 1])
def test_titlebar_click_does_not_move_window(view, jitter):
    widget, window = view
    before = window.pos()
    for _ in range(3):
        mouse(widget, QEvent.Type.MouseButtonPress, (30, 15), buttons=Qt.MouseButton.LeftButton)
        mouse(widget, QEvent.Type.MouseMove, (30 + jitter, 15), buttons=Qt.MouseButton.LeftButton)
        mouse(widget, QEvent.Type.MouseButtonRelease, (30 + jitter, 15))
    assert window.moves == []
    assert window.pos() == before


def test_page_click_and_controls_outside_view_do_not_move_window(view):
    widget, window = view
    mouse(widget, QEvent.Type.MouseButtonPress, (100, 200), buttons=Qt.MouseButton.LeftButton)
    mouse(widget, QEvent.Type.MouseButtonRelease, (100, 200))
    other = QWidget(window)
    mouse(other, QEvent.Type.MouseButtonPress, (20, 15), buttons=Qt.MouseButton.LeftButton)
    mouse(other, QEvent.Type.MouseButtonRelease, (20, 15))
    assert window.moves == []


def test_real_drag_moves_once_and_release_does_not_repeat_geometry_change(view):
    widget, window = view
    start = widget.mapToGlobal(QPoint(30, 15))
    end = start + QPoint(100, 50)
    before = window.pos()
    mouse(widget, QEvent.Type.MouseButtonPress, (30, 15), buttons=Qt.MouseButton.LeftButton)
    mouse(widget, QEvent.Type.MouseMove, (130, 65), buttons=Qt.MouseButton.LeftButton, global_point=end)
    release = widget.mapFromGlobal(end)
    mouse(widget, QEvent.Type.MouseButtonRelease, (release.x(), release.y()), global_point=end)
    assert window.pos() == before + QPoint(100, 50)
    assert window.moves == [before + QPoint(100, 50)]


def test_deactivation_clears_interrupted_drag(view):
    widget, window = view
    mouse(widget, QEvent.Type.MouseButtonPress, (30, 15), buttons=Qt.MouseButton.LeftButton)
    QApplication.sendEvent(window, QEvent(QEvent.Type.WindowDeactivate))
    mouse(widget, QEvent.Type.MouseButtonRelease, (300, 200))
    assert window.moves == []


def test_webengine_loads_with_drag_filter_in_a_fresh_process(tmp_path):
    """Loading real WebEngine children catches application-filter binding crashes."""
    import os
    from pathlib import Path
    import subprocess
    import sys
    script = '''
from PySide6.QtCore import QTimer
from PySide6.QtWidgets import QApplication, QWidget
from app import DesktopView
app = QApplication([])
window = QWidget()
view = DesktopView(window)
loaded = []
def finished(ok):
    loaded.append(ok)
    QTimer.singleShot(100, app.quit)
view.loadFinished.connect(finished)
view.setHtml('<html><title>drag-filter-regression</title><body>local fixture</body></html>')
window.show()
QTimer.singleShot(15000, app.quit)
app.exec()
assert loaded == [True]
assert view.title() == 'drag-filter-regression'
'''
    result = subprocess.run([sys.executable, '-c', script],
                            cwd=Path(__file__).resolve().parents[1],
                            env={**os.environ, 'QT_QPA_PLATFORM': 'offscreen',
                                 'QTWEBENGINE_CHROMIUM_FLAGS': '--disable-gpu'},
                            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=25)
    assert result.returncode == 0


def test_polished_web_child_receives_titlebar_events(view, qt):
    widget, window = view
    child = QWidget(widget)
    child.setGeometry(0, 0, 500, 100)
    child.show()
    qt.processEvents()
    before = widget.drag_presses
    mouse(child, QEvent.Type.MouseButtonPress, (30, 15), buttons=Qt.MouseButton.LeftButton)
    mouse(child, QEvent.Type.MouseButtonRelease, (30, 15))
    assert widget.drag_presses == before + 1
    assert widget.drag_anchor is None
