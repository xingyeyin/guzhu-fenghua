"""
================================================================
 GLB模型 → 二维码 → 手机扫码看3D模型 一键脚本
================================================================
 使用方式:
   python serve_glb.py 你的模型.glb
   python serve_glb.py 你的模型.glb --name "我的模型名称"
   python serve_glb.py 你的模型.glb --port 8888

 功能:
   1. 复制GLB文件到 models/ 目录
   2. 启动本地HTTP服务器
   3. 自动生成二维码（保存到 images/qrcode/）
   4. 手机扫码即可在浏览器中查看3D模型
================================================================
"""
import os
import sys
import socket
import argparse
import shutil
import threading
import http.server
import urllib.parse
from datetime import datetime

# ============ 配置 ============
PROJECT_DIR = r"e:\比赛\计算机设计大赛\2026067493-参赛作品文件夹"
MODELS_DIR = os.path.join(PROJECT_DIR, "models")
QRCODE_DIR = os.path.join(PROJECT_DIR, "images", "qrcode")
VIEWER_HTML = "glb_qrcode_viewer.html"


def get_local_ip():
    """获取本机局域网IP"""
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("8.8.8.8", 80))
        ip = s.getsockname()[0]
        s.close()
        return ip
    except Exception:
        return "127.0.0.1"


def find_free_port(preferred=8080):
    """找可用端口"""
    for port in range(preferred, preferred + 100):
        try:
            with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
                s.bind(("", port))
                return port
        except OSError:
            continue
    return 8080


def generate_qr(url, save_path, label):
    """生成二维码图片"""
    try:
        import qrcode
    except ImportError:
        print("  [ERROR] 缺少 qrcode 库，正在安装...")
        os.system(f"{sys.executable} -m pip install qrcode[pil] -q")
        import qrcode

    os.makedirs(os.path.dirname(save_path), exist_ok=True)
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
    print(f"  [QR] {label}: {save_path} ({size_kb} KB)")
    return save_path


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    """HTTP请求处理器"""
    def log_message(self, format, *args):
        pass  # 静默

    def end_headers(self):
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET')
        self.send_header('Cache-Control', 'no-cache')
        super().end_headers()


def main():
    parser = argparse.ArgumentParser(description="GLB模型 → 二维码 → 手机扫码看3D模型")
    parser.add_argument("glb_file", help="GLB模型文件路径")
    parser.add_argument("--name", "-n", default=None, help="模型显示名称（可选，默认使用文件名）")
    parser.add_argument("--port", "-p", type=int, default=8080, help="HTTP服务器端口（默认8080）")
    args = parser.parse_args()

    # 检查GLB文件
    glb_src = os.path.abspath(args.glb_file)
    if not os.path.exists(glb_src):
        print(f"错误: 找不到文件 {glb_src}")
        sys.exit(1)

    if not glb_src.lower().endswith('.glb'):
        print(f"警告: 文件不是 .glb 格式，可能无法正常加载")

    # 模型名称
    model_name = args.name or os.path.splitext(os.path.basename(glb_src))[0]
    glb_filename = os.path.basename(glb_src)

    print("=" * 60)
    print("  GLB模型 → 二维码 → 手机扫码看3D模型")
    print("=" * 60)
    print(f"\n  模型文件: {glb_src}")
    print(f"  模型名称: {model_name}")

    # 复制GLB到models目录
    os.makedirs(MODELS_DIR, exist_ok=True)
    glb_dest = os.path.join(MODELS_DIR, glb_filename)
    shutil.copy2(glb_src, glb_dest)
    print(f"  已复制到: {glb_dest}")

    # 获取IP和端口
    local_ip = get_local_ip()
    port = find_free_port(args.port)

    # 构建URL（URL编码模型路径）
    glb_rel_path = f"models/{glb_filename}"
    glb_encoded = urllib.parse.quote(glb_rel_path, safe='/')
    model_url = f"http://{local_ip}:{port}/{VIEWER_HTML}?glb={glb_encoded}&name={urllib.parse.quote(model_name)}"

    print(f"\n  局域网IP: {local_ip}")
    print(f"  端口:     {port}")
    print(f"  模型URL:  {model_url}")

    # 生成二维码
    print(f"\n--- 生成二维码 ---")
    qr_filename = f"glb_{model_name}.png"
    qr_path = os.path.join(QRCODE_DIR, qr_filename)
    generate_qr(model_url, qr_path, model_name)

    # 也生成一份到项目根目录
    qr_root = os.path.join(PROJECT_DIR, f"qrcode_{model_name}.png")
    import shutil as sh
    sh.copy2(qr_path, qr_root)
    print(f"  [QR] 副本: {qr_root}")

    # 启动HTTP服务器
    os.chdir(PROJECT_DIR)
    server = http.server.HTTPServer(("0.0.0.0", port), QuietHandler)
    server_thread = threading.Thread(target=server.serve_forever, daemon=True)
    server_thread.start()

    print(f"\n{'=' * 60}")
    print(f"  服务已启动!")
    print(f"")
    print(f"  电脑浏览器打开: {model_url}")
    print(f"  手机扫码二维码: {qr_root}")
    print(f"")
    print(f"  按 Enter 键停止服务...")
    print(f"{'=' * 60}")

    try:
        input()
    except KeyboardInterrupt:
        pass

    print("\n服务已停止。")
    server.shutdown()


if __name__ == "__main__":
    main()