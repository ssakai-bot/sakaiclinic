"""serve.ps1 の macOS／Linux 版 — 動きは同じ。

index.html は <html>／<head> のない断片のファイルなので、charset・viewport の meta を入れた
HTML の枠で包んで返す。img/<名前>.jpg だけはファイルをそのまま返し、ほかの道はすべてアプリの本体を返す。

使い方：python3 .claude/serve.py --file index.html [--port 8765]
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
                # 要求のたびに読み直す — ファイルを直したら、再読み込みだけで反映される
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
