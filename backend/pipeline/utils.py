"""
pipeline/utils.py - 通用工具函数
路径解析、日志初始化、JSON读写
"""
import os
import sys
import json
import logging
from datetime import datetime

# 获取项目根目录 (backend 的上级)
PROJECT_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))


def get_config_path():
    """返回配置文件绝对路径"""
    return os.path.join(PROJECT_ROOT, "backend", "pipeline_config.json")


def load_config():
    """加载配置文件"""
    config_path = get_config_path()
    with open(config_path, "r", encoding="utf-8") as f:
        return json.load(f)


def resolve_path(relative_from_config):
    """
    将配置文件中的相对路径解析为绝对路径
    relative_from_config 是相对于 backend/ 目录的路径
    """
    backend_dir = os.path.join(PROJECT_ROOT, "backend")
    return os.path.abspath(os.path.join(backend_dir, relative_from_config))


def setup_logger(name, log_dir=None):
    """
    初始化日志器，同时输出到控制台和文件
    """
    if log_dir is None:
        log_dir = resolve_path("./pipeline_logs")
    os.makedirs(log_dir, exist_ok=True)

    logger = logging.getLogger(name)
    logger.setLevel(logging.DEBUG)

    # 防止重复添加 handler
    if logger.handlers:
        return logger

    formatter = logging.Formatter(
        "[%(asctime)s] %(levelname)-7s %(name)s - %(message)s",
        datefmt="%Y-%m-%d %H:%M:%S"
    )

    # 文件 handler
    log_file = os.path.join(
        log_dir, f"{name}_{datetime.now().strftime('%Y%m%d_%H%M%S')}.log"
    )
    fh = logging.FileHandler(log_file, encoding="utf-8")
    fh.setLevel(logging.DEBUG)
    fh.setFormatter(formatter)
    logger.addHandler(fh)

    # 控制台 handler
    ch = logging.StreamHandler(sys.stdout)
    ch.setLevel(logging.INFO)
    ch.setFormatter(formatter)
    logger.addHandler(ch)

    return logger


def ensure_dir(path):
    """确保目录存在"""
    os.makedirs(path, exist_ok=True)


def list_subdirs(base_path):
    """列出指定目录下的所有子文件夹名"""
    if not os.path.isdir(base_path):
        return []
    return [
        d for d in os.listdir(base_path)
        if os.path.isdir(os.path.join(base_path, d))
        and not d.startswith(".")
    ]


def list_images(dir_path):
    """列出目录中的图片文件（jpg/jpeg/png/webp）"""
    if not os.path.isdir(dir_path):
        return []
    extensions = {".jpg", ".jpeg", ".png", ".webp", ".bmp", ".tiff"}
    return sorted([
        f for f in os.listdir(dir_path)
        if os.path.splitext(f)[1].lower() in extensions
    ])


def read_json(filepath):
    """读取 JSON 文件"""
    with open(filepath, "r", encoding="utf-8") as f:
        return json.load(f)


def write_json(filepath, data):
    """写入 JSON 文件"""
    os.makedirs(os.path.dirname(filepath), exist_ok=True)
    with open(filepath, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
