"""
deploy_and_serve.py - 一键部署脚本
1. 启动本地 HTTP 服务器
2. 为首页和 buildings 下每个建筑页面生成二维码
"""
import os
import sys
import socket
import webbrowser
import threading
import http.server
import json
import qrcode
from pathlib import Path
from datetime import datetime


def get_local_ip():
    """获取本机局域网 IP"""
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("8.8.8.8", 80))
        ip = s.getsockname()[0]
        s.close()
        return ip
    except Exception:
        return "127.0.0.1"


def find_free_port(start=8080, end=8100):
    """找一个可用端口"""
    for port in range(start, end):
        try:
            with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
                s.bind(("", port))
                return port
        except OSError:
            continue
    return start


def generate_qrcodes(base_url, output_dir, project_dir):
    """生成首页 + 建筑页面二维码"""
    os.makedirs(output_dir, exist_ok=True)
    generated = []

    # 首页二维码
    _gen_qr(f"{base_url}/index.html", os.path.join(output_dir, "homepage.png"), "首页")
    generated.append({"name": "首页", "url": f"{base_url}/index.html", "qr": "homepage.png"})

    # 3D 查看页二维码（通用模板）
    _gen_qr(f"{base_url}/view_build.html?model=build01", os.path.join(output_dir, "3d_viewer_example.png"), "3D查看示例")
    generated.append({"name": "3D查看示例", "url": f"{base_url}/view_build.html?model=build01", "qr": "3d_viewer_example.png"})

    # buildings 目录下的建筑页面
    buildings_dir = os.path.join(project_dir, "buildings")
    if os.path.isdir(buildings_dir):
        count = 0
        for f in sorted(os.listdir(buildings_dir)):
            if f.endswith(".html"):
                name = f.replace(".html", "")
                url = f"{base_url}/buildings/{f}"
                qr_path = os.path.join(output_dir, f"{name}.png")
                _gen_qr(url, qr_path, name)
                generated.append({"name": name, "url": url, "qr": f"{name}.png"})
                count += 1
                if count >= 10:  # 先生成前10个建筑
                    break

        print(f"\n  已为 {count} 个建筑页面生成二维码（buildings 共 {len([f for f in os.listdir(buildings_dir) if f.endswith('.html')])} 个）")

    # 写入链接汇总 JSON
    link_data = {
        "generated_at": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        "base_url": base_url,
        "buildings": generated
    }
    with open(os.path.join(output_dir, "_links.json"), "w", encoding="utf-8") as f:
        json.dump(link_data, f, ensure_ascii=False, indent=2)

    return generated


def _gen_qr(url, save_path, label):
    """生成单个二维码"""
    qr = qrcode.QRCode(
        version=None,
        error_correction=qrcode.constants.ERROR_CORRECT_H,
        box_size=16,
        border=4,
    )
    qr.add_data(url)
    qr.make(fit=True)
    img = qr.make_image(fill_color="#2D5F54", back_color="white")
    img = img.resize((1024, 1024))
    img.save(save_path, "PNG")
    size_kb = os.path.getsize(save_path) // 1024
    print(f"  [QR] {label}: {url} -> {save_path} ({size_kb} KB)")


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    """静默 HTTP 服务器"""
    def log_message(self, format, *args):
        pass  # 静默日志

    def end_headers(self):
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET')
        self.send_header('Cache-Control', 'no-cache')
        super().end_headers()


def main():
    project_dir = r"e:\比赛\计算机设计大赛\2026067493-参赛作品文件夹"
    qrcode_dir = os.path.join(project_dir, "images", "qrcode")

    local_ip = get_local_ip()
    port = find_free_port()
    base_url = f"http://{local_ip}:{port}"

    print("=" * 60)
    print("  古筑风华 - 本地部署服务")
    print("=" * 60)
    print(f"\n  本机 IP: {local_ip}")
    print(f"  端口: {port}")
    print(f"  基础地址: {base_url}")

    # 生成二维码
    print(f"\n--- 生成二维码 ---")
    generated = generate_qrcodes(base_url, qrcode_dir, project_dir)

    # 切换到项目目录启动服务器
    os.chdir(project_dir)

    # 启动 HTTP 服务器
    server = http.server.HTTPServer(("0.0.0.0", port), QuietHandler)
    server_thread = threading.Thread(target=server.serve_forever, daemon=True)
    server_thread.start()

    print(f"\n--- 服务已启动 ---")
    print(f"\n  首页: {base_url}/index.html")
    print(f"  地图: {base_url}/ditu.html")
    print(f"  3D查看: {base_url}/view_build.html?model=build01")
    print(f"\n  二维码保存目录: {qrcode_dir}")
    print(f"\n  手机扫码提示: 确保手机与电脑在同一局域网内")
    print(f"\n  按 Ctrl+C 停止服务\n")

    # 自动打开浏览器
    webbrowser.open(f"{base_url}/index.html")

    # 主页二维码保存一份到项目根方便查看
    _gen_qr(base_url, os.path.join(project_dir, "qrcode_home.png"), "首页快捷")

    try:
        while True:
            import time
            time.sleep(1)
    except KeyboardInterrupt:
        print("\n服务已停止。")
        server.shutdown()


if __name__ == "__main__":
    main()
