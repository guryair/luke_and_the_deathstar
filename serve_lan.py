#!/usr/bin/env python3
"""
Multi-threaded LAN HTTP server for Luke & The Death Star.
Serves the current directory on 0.0.0.0:8080 (all interfaces) using ThreadingHTTPServer
with Cache-Control: no-store so phones and other computers on the same network can
connect simultaneously without blocking and get live updates on refresh!
"""
import http.server
import re
import socket
import subprocess
import sys

PORT = int(sys.argv[1]) if len(sys.argv) > 1 and sys.argv[1].isdigit() else 8080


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


class NoCacheHTTPRequestHandler(http.server.SimpleHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def address_string(self):
        """Return client IP directly without reverse-DNS lookup (prevents 5-10s hangs on LAN)."""
        return self.client_address[0]

    def log_message(self, format, *args):
        client_ip = self.client_address[0]
        print(f"📥 [{self.log_date_time_string()}] Request from {client_ip}: {format % args}", flush=True)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0")
        self.send_header("Pragma", "no-cache")
        self.send_header("Expires", "0")
        self.send_header("Access-Control-Allow-Origin", "*")
        super().end_headers()


def get_all_lan_ips():
    """Return a list of (interface_name, ipv4_address) for all non-loopback interfaces."""
    results = []
    try:
        out = subprocess.check_output(["ip", "-4", "-o", "addr", "show"], text=True, stderr=subprocess.DEVNULL)
        for line in out.splitlines():
            parts = line.split()
            if len(parts) >= 4:
                iface = parts[1]
                ip_cidr = parts[3]
                ip_addr = ip_cidr.split("/")[0]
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
    return results


class DualStackThreadingHTTPServer(http.server.ThreadingHTTPServer):
    allow_reuse_address = True
    daemon_threads = True


if __name__ == "__main__":
    lan_ips = get_all_lan_ips()
    with DualStackThreadingHTTPServer(("0.0.0.0", PORT), NoCacheHTTPRequestHandler) as httpd:
        print("=" * 68)
        print("🚀 " + rtl_terminal("השרת פעיל ברשת הביתית (Multi-Threaded Live Server)!"))
        print(f"💻 Local:   http://localhost:{PORT}")
        print("-" * 68)
        print("📱 " + rtl_terminal("כתובות לחיבור ברשת מקומית (LAN):"))
        for iface, ip_addr in lan_ips:
            print(f"   👉 http://{ip_addr}:{PORT}   (interface: {iface})")
        print("=" * 68)
        httpd.serve_forever()
