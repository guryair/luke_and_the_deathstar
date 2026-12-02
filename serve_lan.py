#!/usr/bin/env python3
"""
Home Wi-Fi Live-Reload Server for Luke & The Death Star.
Run on your PC to play and test instantly on your phone over your home network
without waiting for GitHub Pages to rebuild!

Features:
- Serves on 0.0.0.0:5500 (or custom port passed as argument)
- Multi-threaded (handles PC + phone simultaneously)
- Automatic Live Reload: edits to index.html / style.css / game.js auto-refresh your phone!
- Cache-Control: no-store + Connection: close for reliable mobile browser loading
"""
import http.server
import os
import re
import socket
import subprocess
import sys

PORT = int(sys.argv[1]) if len(sys.argv) > 1 and sys.argv[1].isdigit() else 5500
WATCHED_FILES = ("index.html", "style.css", "game.js")

LIVE_RELOAD_SNIPPET = """
<div id="local-live-badge" style="position:fixed;bottom:4px;left:50%;transform:translateX(-50%);z-index:9999;background:rgba(0,230,118,0.18);border:1px solid #00e676;color:#b9f6ca;font:700 10px monospace;padding:2px 8px;border-radius:999px;pointer-events:none;opacity:0.75;">🏠 LIVE HOME</div>
<script>
(function () {
    let lastVer = null;
    async function checkUpdate() {
        try {
            const res = await fetch('/__version?t=' + Date.now(), { cache: 'no-store' });
            if (!res.ok) return;
            const ver = await res.text();
            if (lastVer !== null && ver !== lastVer) {
                window.location.reload();
            }
            lastVer = ver;
        } catch (e) {}
    }
    checkUpdate();
    setInterval(checkUpdate, 1200);
})();
</script>
""".encode("utf-8")


def get_files_version() -> str:
    """Return a combined mtime string of all game files for auto-reload detection."""
    parts = []
    for fname in WATCHED_FILES:
        try:
            parts.append(str(os.stat(fname).st_mtime_ns))
        except OSError:
            parts.append("0")
    return "-".join(parts)


def rtl_terminal(text: str) -> str:
    """Convert logical Hebrew string to visual order for LTR Linux terminals."""
    mirror_map = str.maketrans("()[]<>", ")(][><")
    tokens = re.findall(r"[A-Za-z0-9_./:-]+(?:\s+[A-Za-z0-9_./:-]+)*|[^A-Za-z0-9_./:-]+", text)
    visual_tokens = []
    for tok in reversed(tokens):
        if re.match(r"^[A-Za-z0-9_./:-]", tok):
            visual_tokens.append(tok)
        else:
            visual_tokens.append(tok[::-1].translate(mirror_map))
    return "".join(visual_tokens)


class LiveReloadHTTPRequestHandler(http.server.SimpleHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def address_string(self):
        """Return client IP directly without reverse-DNS lookup (prevents hangs on LAN)."""
        return self.client_address[0]

    def log_message(self, format, *args):
        # Skip noisy /__version polling logs
        if args and isinstance(args[0], str) and "/__version" in args[0]:
            return
        client_ip = self.client_address[0]
        print(f"📥 [{self.log_date_time_string()}] {client_ip} -> {format % args}", flush=True)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0")
        self.send_header("Pragma", "no-cache")
        self.send_header("Expires", "0")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Connection", "close")
        super().end_headers()

    def do_GET(self):
        clean_path = self.path.split("?", 1)[0]

        # Lightweight version polling endpoint for instant auto-reload on phone
        if clean_path == "/__version":
            payload = get_files_version().encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "text/plain; charset=utf-8")
            self.send_header("Content-Length", str(len(payload)))
            self.end_headers()
            self.wfile.write(payload)
            return

        # Inject live-reload script into index.html on the fly (does not modify file on disk)
        if clean_path in ("/", "/index.html"):
            try:
                with open("index.html", "rb") as f:
                    html = f.read()
                if b"</body>" in html:
                    html = html.replace(b"</body>", LIVE_RELOAD_SNIPPET + b"</body>", 1)
                else:
                    html += LIVE_RELOAD_SNIPPET
                self.send_response(200)
                self.send_header("Content-Type", "text/html; charset=utf-8")
                self.send_header("Content-Length", str(len(html)))
                self.end_headers()
                self.wfile.write(html)
                return
            except OSError:
                pass

        super().do_GET()


def get_lan_ips():
    """Return sorted list of (interface_name, ipv4_address), prioritizing real Wi-Fi/Ethernet interfaces."""
    results = []
    try:
        out = subprocess.check_output(["ip", "-4", "-o", "addr", "show"], text=True, stderr=subprocess.DEVNULL)
        for line in out.splitlines():
            parts = line.split()
            if len(parts) >= 4:
                iface = parts[1]
                ip_addr = parts[3].split("/")[0]
                if iface != "lo" and not ip_addr.startswith("127."):
                    results.append((iface, ip_addr))
    except Exception:
        pass

    if not results:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        try:
            s.connect(("8.8.8.8", 80))
            results.append(("lan", s.getsockname()[0]))
        except Exception:
            results.append(("local", "127.0.0.1"))
        finally:
            s.close()

    # Put real Wi-Fi/Ethernet interfaces first, virtual bridges (lxcbr/docker/virbr) last
    def sort_key(item):
        iface = item[0]
        if iface.startswith(("wl", "en", "eth")):
            return (0, iface)
        if iface.startswith(("lxc", "docker", "br-", "virbr", "veth")):
            return (2, iface)
        return (1, iface)

    results.sort(key=sort_key)
    return results


class DualStackThreadingHTTPServer(http.server.ThreadingHTTPServer):
    allow_reuse_address = True
    daemon_threads = True


if __name__ == "__main__":
    os.chdir(os.path.dirname(os.path.abspath(__file__)))
    lan_ips = get_lan_ips()
    primary_ip = lan_ips[0][1] if lan_ips else "127.0.0.1"

    with DualStackThreadingHTTPServer(("0.0.0.0", PORT), LiveReloadHTTPRequestHandler) as httpd:
        print("=" * 70)
        print("🏠 " + rtl_terminal("שרת ביתי מהיר לטלפון (עם רענון אוטומטי - Live Reload)!"))
        print(f"💻 PC Local:    http://localhost:{PORT}")
        print("-" * 70)
        print("📱 " + rtl_terminal("פתח בדפדפן בטלפון (על אותו Wi-Fi ביתי):"))
        for idx, (iface, ip_addr) in enumerate(lan_ips):
            tag = "  ⭐ מומלץ" if idx == 0 else ""
            print(f"   👉 http://{ip_addr}:{PORT}   ({iface}){rtl_terminal(tag) if tag else ''}")
        print("-" * 70)
        print("⚡ " + rtl_terminal("כל שינוי בקוד ירענן את המשחק בטלפון אוטומטית תוך שנייה!"))
        print("🛡️ " + rtl_terminal("אם זו הפעם הראשונה על פורט זה והחיבור נחסם, הרץ פעם אחת:"))
        print(f"   sudo ufw allow {PORT}/tcp")
        print("=" * 70, flush=True)
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\n👋 Server stopped.")
