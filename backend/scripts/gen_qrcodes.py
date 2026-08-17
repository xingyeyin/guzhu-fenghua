import os, sys, json, socket, qrcode

def get_local_ip():
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("8.8.8.8", 80))
        ip = s.getsockname()[0]
        s.close()
        return ip
    except:
        return "127.0.0.1"

def find_free_port(start=8080, end=8100):
    for port in range(start, end):
        try:
            with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
                s.bind(("", port))
                return port
        except OSError:
            continue
    return start

def gen_qr(url, save_path, label):
    os.makedirs(os.path.dirname(save_path), exist_ok=True)
    qr = qrcode.QRCode(version=None, error_correction=qrcode.constants.ERROR_CORRECT_H, box_size=16, border=4)
    qr.add_data(url)
    qr.make(fit=True)
    img = qr.make_image(fill_color="#2D5F54", back_color="white")
    img = img.resize((1024, 1024))
    img.save(save_path, "PNG")
    size_kb = os.path.getsize(save_path) // 1024
    print(f"  [QR] {label}: {save_path} ({size_kb} KB)")

project_dir = r"e:\比赛\计算机设计大赛\2026067493-参赛作品文件夹"
qrcode_dir = os.path.join(project_dir, "images", "qrcode")

local_ip = get_local_ip()
port = find_free_port()
base_url = f"http://{local_ip}:{port}"

gen_qr(f"{base_url}/index.html", os.path.join(qrcode_dir, "homepage.png"), "首页")
gen_qr(f"{base_url}/view_build.html?model=build01", os.path.join(qrcode_dir, "3d_viewer.png"), "3D查看示例")
gen_qr(base_url, os.path.join(project_dir, "qrcode_home.png"), "首页快捷")

buildings_dir = os.path.join(project_dir, "buildings")
if os.path.isdir(buildings_dir):
    htmls = sorted([f for f in os.listdir(buildings_dir) if f.endswith(".html")])
    print(f"  buildings 共 {len(htmls)} 个建筑页面，生成前10个...")
    for f in htmls[:10]:
        name = f.replace(".html", "")
        gen_qr(f"{base_url}/buildings/{f}", os.path.join(qrcode_dir, f"{name}.png"), name)

print(f"\n===DEPLOY_INFO===")
print(f"IP={local_ip}")
print(f"PORT={port}")
print(f"BASE_URL={base_url}")
print(f"QRDIR={qrcode_dir}")
print(f"PROJECT={project_dir}")
print(f"===END===")
