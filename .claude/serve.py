"""serve.ps1 의 macOS/Linux 판 — 동작 동일.

zaiko.html 은 <html>/<head> 없는 조각 파일이므로, charset·viewport 메타가 든
HTML 틀로 감싸서 내보낸다. img/<이름>.jpg 만 파일 그대로, 나머지 경로는 전부 앱 본문.

사용: python3 .claude/serve.py --file zaiko.html [--port 8765]
"""
import argparse
import re
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

HEAD = (
    '<!doctype html><html lang="ja"><head><meta charset="utf-8">'
    '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'
    "</head><body>"
)
IMG_PATH = re.compile(r"^img/[\w-]+\.jpg$")


def make_handler(app_file: Path):
    root = app_file.parent

    class Handler(BaseHTTPRequestHandler):
        def do_GET(self) -> None:
            path = self.path.split("?", 1)[0].lstrip("/")
            img = root / path
            if IMG_PATH.match(path) and img.is_file():
                body, ctype = img.read_bytes(), "image/jpeg"
            else:
                # 요청마다 다시 읽는다 — 파일을 고치면 새로고침만으로 반영
                text = app_file.read_text(encoding="utf-8-sig")
                body = (HEAD + text + "</body></html>").encode("utf-8")
                ctype = "text/html; charset=utf-8"
            self.send_response(200)
            self.send_header("Content-Type", ctype)
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(body)

    return Handler


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--file", required=True)
    parser.add_argument("--port", type=int, default=8765)
    args = parser.parse_args()
    app_file = Path(args.file).resolve()
    server = ThreadingHTTPServer(("localhost", args.port), make_handler(app_file))
    print(f"Serving {app_file.name} at http://localhost:{args.port}/", flush=True)
    server.serve_forever()


if __name__ == "__main__":
    main()
