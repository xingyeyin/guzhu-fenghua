"""
pipeline/step4_generate_links.py - 步骤4：自动生成独立访问链接
基于项目目录结构生成静态网页 URL，写入 data/link_info.xlsx
"""
import os
from .utils import load_config, resolve_path, setup_logger, ensure_dir, read_json, write_json


def generate_links(optimize_results):
    """
    生成每栋建筑的访问链接并写入 Excel
    optimize_results: step3 的输出
    返回: {folder_name: {"url": str, "model_path": str, "name": str}}
    """
    config = load_config()
    log_dir = resolve_path(config["paths"]["log"])
    ensure_dir(log_dir)
    logger = setup_logger("step4_links", log_dir)

    base_url = config["web"]["base_url"]
    view_page = config["web"]["view_page"]
    data_dir = resolve_path(config["paths"]["data"])
    ensure_dir(data_dir)

    # 尝试读取建筑描述数据
    desc_file = os.path.join(data_dir, "building_desc.json")
    descriptions = {}
    if os.path.isfile(desc_file):
        try:
            descriptions = read_json(desc_file)
            logger.info(f"已加载建筑描述: {len(descriptions)} 条")
        except Exception as e:
            logger.warning(f"读取描述文件失败: {e}")

    results = {}
    records = []

    for folder, info in optimize_results.items():
        if info is None:
            continue

        model_path = info["glb_path"]
        # URL 使用 ?model=build01 格式
        url = f"{base_url}/{view_page}?model={folder}"

        # 尝试获取建筑名称（从描述数据或使用文件夹名）
        name = descriptions.get(folder, {}).get("name", folder)

        results[folder] = {
            "url": url,
            "model_path": model_path,
            "name": name
        }

        desc_text = descriptions.get(folder, {}).get("description", "")
        records.append({
            "folder": folder,
            "name": name,
            "url": url,
            "model_path": model_path,
            "description": desc_text,
            "size_mb": round(info.get("size_mb", 0), 2)
        })

        logger.info(f"[{folder}] {name} -> {url}")

    # 写入 JSON（作为数据源，同时可用于 Excel 导出）
    link_info_path = os.path.join(data_dir, "link_info.json")
    write_json(link_info_path, {"buildings": records})
    logger.info(f"链接数据已写入: {link_info_path}")

    # 尝试写入 Excel
    try:
        _write_excel(records, data_dir, logger)
    except ImportError:
        logger.warning(
            "未安装 openpyxl，跳过 Excel 生成。"
            "安装命令: pip install openpyxl"
        )

    return results


def _write_excel(records, data_dir, logger):
    """写入 Excel 文件"""
    import openpyxl
    from openpyxl.styles import Font, Alignment, PatternFill, Border, Side

    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "古建筑3D链接"

    # 表头
    headers = ["编号", "建筑名称", "文件夹", "访问链接", "模型路径", "模型大小(MB)", "简介"]
    header_font = Font(bold=True, size=12, color="FFFFFF")
    header_fill = PatternFill(start_color="2D5F54", end_color="2D5F54", fill_type="solid")
    thin_border = Border(
        left=Side(style="thin"),
        right=Side(style="thin"),
        top=Side(style="thin"),
        bottom=Side(style="thin")
    )

    for col, header in enumerate(headers, 1):
        cell = ws.cell(row=1, column=col, value=header)
        cell.font = header_font
        cell.fill = header_fill
        cell.alignment = Alignment(horizontal="center", vertical="center")
        cell.border = thin_border

    # 数据行
    for row_idx, record in enumerate(records, 2):
        data = [
            row_idx - 1,
            record["name"],
            record["folder"],
            record["url"],
            record["model_path"],
            record["size_mb"],
            record["description"]
        ]
        for col, val in enumerate(data, 1):
            cell = ws.cell(row=row_idx, column=col, value=val)
            cell.alignment = Alignment(vertical="center", wrap_text=True)
            cell.border = thin_border

    # 列宽
    ws.column_dimensions["A"].width = 6
    ws.column_dimensions["B"].width = 18
    ws.column_dimensions["C"].width = 14
    ws.column_dimensions["D"].width = 50
    ws.column_dimensions["E"].width = 40
    ws.column_dimensions["F"].width = 12
    ws.column_dimensions["G"].width = 60

    excel_path = os.path.join(data_dir, "link_info.xlsx")
    wb.save(excel_path)
    logger.info(f"Excel 已生成: {excel_path}")


if __name__ == "__main__":
    # 独立运行：从 buildings 目录扫描已有模型生成链接
    config = load_config()
    buildings_dir = resolve_path(config["paths"]["buildings"])
    optimize_results = {}
    if os.path.isdir(buildings_dir):
        import glob
        for glb in glob.glob(os.path.join(buildings_dir, "*.glb")):
            name = os.path.splitext(os.path.basename(glb))[0]
            size_mb = os.path.getsize(glb) / (1024 * 1024)
            optimize_results[name] = {"glb_path": glb, "size_mb": size_mb}
    results = generate_links(optimize_results)
    print(f"\n已生成 {len(results)} 条链接记录")
