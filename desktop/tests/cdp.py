"""Small page-target CDP driver: Qt does not implement Browser contexts.

Uses Chromium's supported page protocol rather than patching Playwright to hide
its unsupported Browser.setDownloadBehavior command. No protocol traffic logged.
"""
import base64
import json
import time
from pathlib import Path

import httpx
import websocket


class Cdp:
    def __init__(self, port=9224, timeout=30, expected_origin=None):
        end = time.monotonic() + timeout
        while True:
            try:
                targets = httpx.get(f"http://127.0.0.1:{port}/json", timeout=1, trust_env=False).json()
                target = next(t for t in targets if t["type"] == "page" and
                              (expected_origin is None or t.get("url", "").split("#", 1)[0] in
                               (expected_origin + "/", expected_origin + "/index.html")))
                self.ws = websocket.create_connection(target["webSocketDebuggerUrl"], timeout=timeout, suppress_origin=True)
                break
            except (httpx.HTTPError, StopIteration, ConnectionError, websocket.WebSocketException):
                if time.monotonic() >= end:
                    raise RuntimeError("CDP_UNAVAILABLE") from None
                time.sleep(0.1)
        self.identity = 0

    def command(self, method, params=None, session=None):
        self.identity += 1
        identity = self.identity
        request = {"id": identity, "method": method, "params": params or {}}
        if session:
            request["sessionId"] = session
        self.ws.send(json.dumps(request))
        while True:
            value = json.loads(self.ws.recv())
            if value.get("id") == identity:
                if "error" in value:
                    raise RuntimeError("CDP_" + method.replace(".", "_"))
                return value.get("result", {})

    def evaluate(self, expression):
        value = self.command("Runtime.evaluate", {"expression": expression, "awaitPromise": True, "returnByValue": True, "userGesture": True})
        if "exceptionDetails" in value:
            raise RuntimeError("PAGE_EVALUATION_FAILED")
        return value.get("result", {}).get("value")

    def wait(self, expression, timeout=30):
        end = time.monotonic() + timeout
        while time.monotonic() < end:
            if self.evaluate("Boolean(" + expression + ")"):
                return
            time.sleep(0.1)
        raise RuntimeError("PAGE_CONDITION_TIMEOUT")

    def invoke(self, command, args=None):
        payload = json.dumps({"command": command, "args": args or {}})
        return self.evaluate("""new Promise((resolve,reject)=>{
          const request=""" + payload + """; request.id=crypto.randomUUID();
          const finish=(event)=>{const response=JSON.parse(event.detail);
            if(response.id!==request.id)return;
            window.removeEventListener('bcd:response',finish); clearTimeout(timer);
            response.error?reject(new Error(response.error)):resolve(response.result);};
          const timer=setTimeout(()=>{window.removeEventListener('bcd:response',finish);reject(new Error('COMMAND_TIMEOUT'));},45000);
          window.addEventListener('bcd:response',finish);
          window.dispatchEvent(new CustomEvent('bcd:request',{detail:JSON.stringify(request)}));
        })""")

    def click(self, selector):
        selector = json.dumps(selector)
        self.wait(f"(() => {{ const e=document.querySelector({selector}); if(!e||e.disabled)return false; const r=e.getBoundingClientRect();const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return !!hit && (hit===e||e.contains(hit)); }})()")
        bounds = self.evaluate(f"(() => {{ const e=document.querySelector({selector}); if(!e)return null; const r=e.getBoundingClientRect(); return {{x:r.x+r.width/2,y:r.y+r.height/2}} }})()")
        if not bounds:
            raise RuntimeError("ELEMENT_NOT_FOUND")
        self.command("Input.dispatchMouseEvent", {"type": "mousePressed", "button": "left", "clickCount": 1, **bounds})
        self.command("Input.dispatchMouseEvent", {"type": "mouseReleased", "button": "left", "clickCount": 1, **bounds})

    def screenshot(self, path):
        value = self.command("Page.captureScreenshot", {"format": "png"})
        Path(path).write_bytes(base64.b64decode(value["data"]))

    def close(self):
        self.ws.close()
