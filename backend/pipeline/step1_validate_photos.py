"""
pipeline/step1_validate_photos.py - 步骤1：图片校验
遍历 images/raw_photo 下每个建筑子文件夹，检查图片数量
图片少于8张输出警告日志
"""
import os
from .utils import load_config, resolve_path, setup_logger, list_subdirs, list_images, ensure_dir


MIN_PHOTO_COUNT = 8


def validate_photos():
    """
    校验所有建筑子文件夹中的照片数量
    返回: {folder_name: {"ok": bool, "count": int, "path": str}}
    """
    config = load_config()
    log_dir = resolve_path(config["paths"]["log"])
    ensure_dir(log_dir)
    logger = setup_logger("step1_validate", log_dir)

    raw_photo_dir = resolve_path(config["paths"]["raw_photo"])
    logger.info(f"开始校验照片目录: {raw_photo_dir}")

    if not os.path.isdir(raw_photo_dir):
        logger.error(f"原始照片目录不存在: {raw_photo_dir}")
        logger.error("请先创建 images/raw_photo/ 目录并按 build01、build02... 子文件夹存放照片")
        return {}

    folders = list_subdirs(raw_photo_dir)
    if not folders:
        logger.warning("未找到任何建筑子文件夹")
        return {}

    results = {}
    for folder in sorted(folders):
        folder_path = os.path.join(raw_photo_dir, folder)
        images = list_images(folder_path)
        count = len(images)
        ok = count >= MIN_PHOTO_COUNT
        results[folder] = {
            "ok": ok,
            "count": count,
            "path": folder_path,
            "images": images
        }

        if ok:
            logger.info(f"[{folder}] 照片数量: {count} 张 - 合格")
        else:
            logger.warning(
                f"[{folder}] 照片数量: {count} 张 - 不足 {MIN_PHOTO_COUNT} 张，"
                f"建模效果可能不佳！建议补拍至至少 {MIN_PHOTO_COUNT} 张"
            )

    # 汇总
    total = len(results)
    passed = sum(1 for v in results.values() if v["ok"])
    failed = total - passed
    logger.info(f"校验完成: 共 {total} 个建筑文件夹，{passed} 个合格，{failed} 个不足")

    return results


if __name__ == "__main__":
    results = validate_photos()
    for name, info in results.items():
        status = "OK" if info["ok"] else "WARN"
        print(f"  [{status}] {name}: {info['count']} 张照片")
