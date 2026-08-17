"""
pipeline/step5_generate_qrcodes.py - 步骤5：批量生成高清二维码
读取 data/link_info 中的所有链接，批量生成二维码 PNG
保存至 images/qrcode 文件夹
"""
import os
from .utils import load_config, resolve_path, setup_logger, ensure_dir, read_json


def generate_qrcodes(link_results=None):
    """
    批量生成二维码
    link_results: step4 的输出，如果为 None 则从 JSON 读取
    返回: {folder_name: {"qr_path": str}}
    """
    config = load_config()
    log_dir = resolve_path(config["paths"]["log"])
    ensure_dir(log_dir)
    logger = setup_logger("step5_qrcode", log_dir)

    qrcode_dir = resolve_path(config["paths"]["qrcode"])
    ensure_dir(qrcode_dir)

    qr_size = config["qrcode"].get("size", 1024)

    # 如果没有传入结果，从 JSON 读取
    if link_results is None:
        data_dir = resolve_path(config["paths"]["data"])
        link_info_path = os.path.join(data_dir, "link_info.json")
        if not os.path.isfile(link_info_path):
            logger.error(f"链接数据文件不存在: {link_info_path}")
            logger.error("请先运行 step4_generate_links")
            return {}
        link_data = read_json(link_info_path)
        link_results = {}
        for record in link_data.get("buildings", []):
            folder = record["folder"]
            link_results[folder] = {"url": record["url"], "name": record["name"]}

    # 检查依赖
    try:
        import qrcode
        from qrcode.constants import ERROR_CORRECT_H
    except ImportError:
        logger.error("未安装 qrcode 库！安装命令: pip install qrcode[pil]")
        return {}

    results = {}
    for folder, info in link_results.items():
        url = info.get("url", "")
        if not url:
            logger.warning(f"[{folder}] 无访问链接，跳过")
            continue

        qr_path = os.path.join(qrcode_dir, f"{folder}.png")

        try:
            qr = qrcode.QRCode(
                version=None,
                error_correction=ERROR_CORRECT_H,
                box_size=qr_size // 37 + 1,
                border=4,
            )
            qr.add_data(url)
            qr.make(fit=True)

            img = qr.make_image(fill_color="#2D5F54", back_color="white")
            img = img.resize((qr_size, qr_size))

            img.save(qr_path, "PNG")
            logger.info(f"[{folder}] 二维码已生成: {qr_path}")
            results[folder] = {"qr_path": qr_path}

        except Exception as e:
            logger.error(f"[{folder}] 二维码生成失败: {e}")
            results[folder] = None

    logger.info(f"二维码批量生成完成: {sum(1 for v in results.values() if v)} 个成功")
    return results


if __name__ == "__main__":
    results = generate_qrcodes()
    print(f"\n已生成 {len(results)} 个二维码")
