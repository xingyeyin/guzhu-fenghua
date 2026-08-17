"""
pipeline/step2_tripo3d_modeling.py - 步骤2：Tripo3D API 批量建模
读取对应文件夹照片，调用多图生3D接口生成原始GLB
先临时存入 backend/temp_model
"""
import os
import time
import json
import base64
import requests
from .utils import load_config, resolve_path, setup_logger, list_images, ensure_dir


def _encode_image_base64(filepath):
    """将图片编码为 base64"""
    with open(filepath, "rb") as f:
        return base64.b64encode(f.read()).decode("utf-8")


def _get_mime(ext):
    """根据扩展名返回 MIME 类型"""
    mapping = {
        ".jpg": "image/jpeg",
        ".jpeg": "image/jpeg",
        ".png": "image/png",
        ".webp": "image/webp",
    }
    return mapping.get(ext.lower(), "image/jpeg")


def _create_task(api_key, base_url, image_files):
    """
    调用 Tripo3D 创建建模任务
    image_files: [{"file_name": "xxx.jpg", "image_base64": "...", "type": "image/jpeg"}, ...]
    """
    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json"
    }
    payload = {
        "type": "image_to_model",
        "file": {
            "type": "images",
            "images": image_files
        },
        "output": {
            "format": "glb",
            "level": "high",
            "texture": True
        }
    }

    resp = requests.post(
        f"{base_url}/task/create",
        headers=headers,
        json=payload,
        timeout=60
    )
    resp.raise_for_status()
    return resp.json()


def _poll_task(api_key, base_url, task_id, poll_interval, max_wait):
    """
    轮询任务状态直到完成
    返回: {"code": "SUCCESS", "model_id": "xxx"} 或异常
    """
    headers = {"Authorization": f"Bearer {api_key}"}
    elapsed = 0

    while elapsed < max_wait:
        resp = requests.get(
            f"{base_url}/task/{task_id}",
            headers=headers,
            timeout=30
        )
        resp.raise_for_status()
        data = resp.json()
        status = data.get("data", {}).get("status", "")

        if status in ("SUCCESS", "success"):
            return data
        elif status in ("FAILED", "failed"):
            raise RuntimeError(f"Tripo3D 建模任务失败: {data}")

        time.sleep(poll_interval)
        elapsed += poll_interval

    raise TimeoutError(f"Tripo3D 建模超时 ({max_wait}s)")


def _download_model(api_key, base_url, model_id, save_path):
    """下载生成的 GLB 模型"""
    headers = {"Authorization": f"Bearer {api_key}"}
    resp = requests.get(
        f"{base_url}/model/{model_id}/download",
        headers=headers,
        timeout=300,
        stream=True
    )
    resp.raise_for_status()

    ensure_dir(os.path.dirname(save_path))
    with open(save_path, "wb") as f:
        for chunk in resp.iter_content(chunk_size=8192):
            f.write(chunk)


def tripo3d_batch_model(photo_validation_results, skip_existing=True):
    """
    批量调用 Tripo3D API 建模
    photo_validation_results: step1 的输出
    skip_existing: 如果 temp_model 中已有对应 GLB 则跳过
    返回: {folder_name: {"glb_path": str, "model_id": str} 或 None}
    """
    config = load_config()
    log_dir = resolve_path(config["paths"]["log"])
    ensure_dir(log_dir)
    logger = setup_logger("step2_tripo3d", log_dir)

    tripo_cfg = config["tripo3d"]
    api_key = tripo_cfg["api_key"]
    base_url = tripo_cfg["base_url"]
    poll_interval = tripo_cfg.get("poll_interval", 10)
    max_wait = tripo_cfg.get("max_wait_seconds", 600)

    if api_key == "YOUR_TRIPO3D_API_KEY_HERE":
        logger.error("Tripo3D API Key 未配置！请修改 pipeline_config.json 中的 tripo3d.api_key")
        return {}

    temp_dir = resolve_path(config["paths"]["temp_model"])
    ensure_dir(temp_dir)
    logger.info(f"临时模型存储目录: {temp_dir}")

    results = {}
    for folder, info in photo_validation_results.items():
        glb_path = os.path.join(temp_dir, f"{folder}.glb")

        # 跳过已存在
        if skip_existing and os.path.isfile(glb_path):
            logger.info(f"[{folder}] 已存在临时模型，跳过: {glb_path}")
            results[folder] = {"glb_path": glb_path, "model_id": "existing"}
            continue

        folder_abs = info["path"]
        images = info["images"]
        if not images:
            logger.warning(f"[{folder}] 无图片，跳过")
            continue

        # 编码所有图片
        logger.info(f"[{folder}] 正在上传 {len(images)} 张照片到 Tripo3D...")
        image_files = []
        for img_name in images:
            img_path = os.path.join(folder_abs, img_name)
            ext = os.path.splitext(img_name)[1]
            try:
                b64 = _encode_image_base64(img_path)
                image_files.append({
                    "file_name": img_name,
                    "image_base64": b64,
                    "type": _get_mime(ext)
                })
            except Exception as e:
                logger.warning(f"[{folder}] 读取图片失败 {img_name}: {e}")

        if not image_files:
            logger.error(f"[{folder}] 没有可用图片，跳过")
            continue

        try:
            # 创建任务
            task_data = _create_task(api_key, base_url, image_files)
            task_id = task_data.get("data", {}).get("task_id", "")
            logger.info(f"[{folder}] 建模任务已创建: task_id={task_id}")

            # 轮询
            result = _poll_task(api_key, base_url, task_id, poll_interval, max_wait)
            model_id = result.get("data", {}).get("model_id", "")
            logger.info(f"[{folder}] 建模完成: model_id={model_id}")

            # 下载
            _download_model(api_key, base_url, model_id, glb_path)
            file_size_mb = os.path.getsize(glb_path) / (1024 * 1024)
            logger.info(f"[{folder}] 模型已下载: {glb_path} ({file_size_mb:.1f} MB)")

            results[folder] = {"glb_path": glb_path, "model_id": model_id}

        except Exception as e:
            logger.error(f"[{folder}] 建模失败: {e}")
            results[folder] = None

    return results


if __name__ == "__main__":
    # 独立运行测试
    from .step1_validate_photos import validate_photos
    photo_results = validate_photos()
    modeling_results = tripo3d_batch_model(photo_results)
    print("\n建模结果:")
    for name, info in modeling_results.items():
        status = "OK" if info else "FAIL"
        print(f"  [{status}] {name}")
