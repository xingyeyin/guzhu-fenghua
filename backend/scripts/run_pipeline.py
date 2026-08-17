"""
run_pipeline.py - 全自动化流水线总启动脚本
一键执行：照片校验 → Tripo3D建模 → Blender优化 → 生成链接 → 生成二维码

用法:
  python run_pipeline.py          # 全流程执行
  python run_pipeline.py --skip   # 跳过已有文件的步骤
  python run_pipeline.py --step 1 # 只执行步骤1
  python run_pipeline.py --step 2 # 只执行步骤2
  python run_pipeline.py --step 3 # 只执行步骤3
  python run_pipeline.py --step 4 # 只执行步骤4
  python run_pipeline.py --step 5 # 只执行步骤5
  python run_pipeline.py --step 4-5  # 执行步骤4和5
"""
import os
import sys
import argparse
import time


def main():
    parser = argparse.ArgumentParser(
        description="古建筑3D模型全自动化流水线",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
示例:
  python run_pipeline.py              # 全流程
  python run_pipeline.py --step 1    # 仅照片校验
  python run_pipeline.py --step 4-5   # 仅生成链接+二维码
  python run_pipeline.py --skip       # 全流程，跳过已有文件
        """
    )
    parser.add_argument(
        "--step", type=str, default="all",
        help="指定步骤，如 '1', '3', '4-5'，默认执行全部"
    )
    parser.add_argument(
        "--skip", action="store_true",
        help="跳过已有输出文件的步骤（增量模式）"
    )
    args = parser.parse_args()

    # 确保在项目根目录的 backend 下运行
    backend_dir = os.path.dirname(os.path.abspath(__file__))
    os.chdir(backend_dir)

    # 将 backend 目录加入 sys.path
    if backend_dir not in sys.path:
        sys.path.insert(0, backend_dir)

    # 解析步骤范围
    if args.step == "all":
        steps = [1, 2, 3, 4, 5]
    else:
        steps = []
        for part in args.step.split(","):
            part = part.strip()
            if "-" in part:
                start, end = part.split("-", 1)
                steps.extend(range(int(start), int(end) + 1))
            else:
                steps.append(int(part))

    skip_existing = args.skip
    print("=" * 60)
    print("  古建筑照片→3D模型→网页查看→二维码 全自动化流水线")
    print(f"  执行步骤: {steps}")
    print(f"  跳过已有: {'是' if skip_existing else '否'}")
    print("=" * 60)

    start_time = time.time()

    # ========== 步骤1：照片校验 ==========
    if 1 in steps:
        print("\n" + "=" * 40)
        print("  步骤1/5: 照片校验")
        print("=" * 40)
        from pipeline.step1_validate_photos import validate_photos
        photo_results = validate_photos()
        print(f"\n校验结果: {len(photo_results)} 个建筑文件夹")

    # ========== 步骤2：Tripo3D建模 ==========
    if 2 in steps:
        print("\n" + "=" * 40)
        print("  步骤2/5: Tripo3D API 批量建模")
        print("=" * 40)
        if 'photo_results' not in dir():
            from pipeline.step1_validate_photos import validate_photos
            photo_results = validate_photos()
        from pipeline.step2_tripo3d_modeling import tripo3d_batch_model
        modeling_results = tripo3d_batch_model(photo_results, skip_existing)
        print(f"\n建模结果: {sum(1 for v in modeling_results.values() if v)} 个成功")

    # ========== 步骤3：Blender优化 ==========
    if 3 in steps:
        print("\n" + "=" * 40)
        print("  步骤3/5: Blender 无头后台批量优化")
        print("=" * 40)
        if 'modeling_results' not in dir():
            # 尝试从 temp_model 目录扫描
            from pipeline.utils import load_config, resolve_path
            config = load_config()
            temp_dir = resolve_path(config["paths"]["temp_model"])
            modeling_results = {}
            if os.path.isdir(temp_dir):
                import glob
                for glb in glob.glob(os.path.join(temp_dir, "*.glb")):
                    name = os.path.splitext(os.path.basename(glb))[0]
                    modeling_results[name] = {"glb_path": glb, "model_id": "local"}
        from pipeline.step3_blender_optimize import blender_optimize_batch
        optimize_results = blender_optimize_batch(modeling_results, skip_existing)
        print(f"\n优化结果: {sum(1 for v in optimize_results.values() if v)} 个成功")

    # ========== 步骤4：生成链接 ==========
    if 4 in steps:
        print("\n" + "=" * 40)
        print("  步骤4/5: 生成独立访问链接")
        print("=" * 40)
        if 'optimize_results' not in dir():
            # 从 buildings 目录扫描
            from pipeline.utils import load_config, resolve_path
            config = load_config()
            buildings_dir = resolve_path(config["paths"]["buildings"])
            optimize_results = {}
            if os.path.isdir(buildings_dir):
                import glob
                for glb in glob.glob(os.path.join(buildings_dir, "*.glb")):
                    name = os.path.splitext(os.path.basename(glb))[0]
                    size_mb = os.path.getsize(glb) / (1024 * 1024)
                    optimize_results[name] = {"glb_path": glb, "size_mb": size_mb}
        from pipeline.step4_generate_links import generate_links
        link_results = generate_links(optimize_results)
        print(f"\n链接生成: {len(link_results)} 条")

    # ========== 步骤5：生成二维码 ==========
    if 5 in steps:
        print("\n" + "=" * 40)
        print("  步骤5/5: 批量生成二维码")
        print("=" * 40)
        from pipeline.step5_generate_qrcodes import generate_qrcodes
        if 'link_results' in dir():
            qr_results = generate_qrcodes(link_results)
        else:
            qr_results = generate_qrcodes()
        print(f"\n二维码生成: {len(qr_results)} 个")

    elapsed = time.time() - start_time
    print("\n" + "=" * 60)
    print(f"  流水线执行完成，耗时 {elapsed:.1f} 秒")
    print("=" * 60)


if __name__ == "__main__":
    main()
