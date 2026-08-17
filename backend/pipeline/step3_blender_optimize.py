"""
pipeline/step3_blender_optimize.py - 步骤3：Blender 无头后台批量优化
对原始模型进行：修复破面、减面压缩、纹理缩放
输出到 buildings 目录
"""
import os
import subprocess
import tempfile
from .utils import load_config, resolve_path, setup_logger, ensure_dir


BLENDER_SCRIPT_TEMPLATE = r'''
import bpy
import sys

# 参数从命令行传入
input_glb = sys.argv[-3]
output_glb = sys.argv[-2]
decimate_ratio = float(sys.argv[-1])

# 清除默认场景
bpy.ops.wm.read_factory_settings(use_empty=True)

# 导入 GLB
bpy.ops.import_scene.gltf(filepath=input_glb)

# 选择所有网格对象
mesh_objects = [obj for obj in bpy.context.scene.objects if obj.type == 'MESH']

if mesh_objects:
    # 合并所有网格（可选，如果有多部件）
    if len(mesh_objects) > 1:
        bpy.ops.object.select_all(action='DESELECT')
        for obj in mesh_objects:
            obj.select_set(True)
        bpy.context.view_layer.objects.active = mesh_objects[0]
        bpy.ops.object.join()

    obj = bpy.context.active_object

    # 1. 修复破面：重新计算法线
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode='OBJECT')

    # 2. 减面修饰器
    decimate = obj.modifiers.new(name="Decimate", type='DECIMATE')
    decimate.ratio = decimate_ratio
    decimate.use_collapse_triangulate = True

    # 应用修饰器
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.modifier_apply(modifier="Decimate")

# 3. 导出优化后的 GLB
bpy.ops.export_scene.gltf(
    filepath=output_glb,
    export_format='GLB',
    export_apply=True,
    export_tangents=False,
    export_colors=True,
)

print(f"Optimized: {output_glb}")
'''


def blender_optimize_batch(modeling_results, skip_existing=True):
    """
    批量调用 Blender 优化模型
    modeling_results: step2 的输出
    skip_existing: 如果 buildings 中已有对应 GLB 则跳过
    返回: {folder_name: {"glb_path": str, "size_mb": float} 或 None}
    """
    config = load_config()
    log_dir = resolve_path(config["paths"]["log"])
    ensure_dir(log_dir)
    logger = setup_logger("step3_blender", log_dir)

    blender_exe = config["blender"].get("blender_exe", "blender")
    decimate_ratio = config["blender"].get("decimate_ratio", 0.3)

    buildings_dir = resolve_path(config["paths"]["buildings"])
    ensure_dir(buildings_dir)

    results = {}
    for folder, info in modeling_results.items():
        if info is None:
            logger.warning(f"[{folder}] 无原始模型，跳过 Blender 优化")
            results[folder] = None
            continue

        input_glb = info["glb_path"]
        output_glb = os.path.join(buildings_dir, f"{folder}.glb")

        # 跳过已存在
        if skip_existing and os.path.isfile(output_glb):
            size_mb = os.path.getsize(output_glb) / (1024 * 1024)
            logger.info(f"[{folder}] 已存在优化模型，跳过: {output_glb} ({size_mb:.1f} MB)")
            results[folder] = {"glb_path": output_glb, "size_mb": size_mb}
            continue

        if not os.path.isfile(input_glb):
            logger.error(f"[{folder}] 原始模型不存在: {input_glb}")
            results[folder] = None
            continue

        # 写入临时 Blender 脚本
        script_content = BLENDER_SCRIPT_TEMPLATE
        with tempfile.NamedTemporaryFile(
            mode="w", suffix=".py", delete=False, encoding="utf-8"
        ) as tmp:
            tmp.write(script_content)
            tmp_script = tmp.name

        try:
            logger.info(f"[{folder}] 开始 Blender 优化 (减面比 {decimate_ratio})...")
            cmd = [
                blender_exe,
                "--background",
                "--python", tmp_script,
                "--", input_glb, output_glb, str(decimate_ratio)
            ]

            proc = subprocess.run(
                cmd,
                capture_output=True,
                text=True,
                timeout=300
            )

            if proc.returncode != 0:
                logger.error(f"[{folder}] Blender 执行失败:\n{proc.stderr}")
                results[folder] = None
            elif os.path.isfile(output_glb):
                size_mb = os.path.getsize(output_glb) / (1024 * 1024)
                logger.info(f"[{folder}] 优化完成: {output_glb} ({size_mb:.1f} MB)")
                results[folder] = {"glb_path": output_glb, "size_mb": size_mb}
            else:
                logger.error(f"[{folder}] Blender 执行完成但输出文件不存在")
                results[folder] = None

        except subprocess.TimeoutExpired:
            logger.error(f"[{folder}] Blender 执行超时")
            results[folder] = None
        except FileNotFoundError:
            logger.error(
                f"未找到 Blender！请确认 blender 已安装并在 PATH 中，"
                f"或在 pipeline_config.json 中配置 blender_exe 的完整路径"
            )
            results[folder] = None
        finally:
            try:
                os.unlink(tmp_script)
            except Exception:
                pass

    # 汇总
    total = len(results)
    success = sum(1 for v in results.values() if v is not None)
    logger.info(f"Blender 优化完成: {success}/{total} 个成功")

    return results


if __name__ == "__main__":
    # 独立运行测试
    print("请先运行 step1 和 step2，或确保 temp_model 中有原始 GLB 文件")
