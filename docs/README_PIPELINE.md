# 古建筑照片→3D模型→网页查看→二维码 全自动化流水线

## 项目概述

本流水线实现从古建筑环绕实拍照片到3D模型展示的全自动化处理流程：

```
实拍照片 → Tripo3D AI建模 → Blender轻量化优化 → 网页3D查看 → 永久二维码
```

## 目录结构

```
2026067493-参赛作品文件夹/
├── images/
│   ├── raw_photo/          ← 放入实拍照片（按 build01、build02... 分文件夹）
│   └── qrcode/             ← 自动生成的二维码 PNG
├── buildings/              ← 自动生成的轻量化 .glb 模型
├── backend/
│   ├── pipeline_config.json   ← 全局配置（API Key、路径等）
│   ├── run_pipeline.py        ← 一键总启动脚本
│   ├── requirements_pipeline.txt  ← Python 依赖
│   ├── pipeline/              ← 自动化脚本模块
│   │   ├── __init__.py
│   │   ├── utils.py           ← 通用工具
│   │   ├── step1_validate_photos.py   ← 图片校验
│   │   ├── step2_tripo3d_modeling.py  ← Tripo3D 建模
│   │   ├── step3_blender_optimize.py  ← Blender 优化
│   │   ├── step4_generate_links.py    ← 生成链接
│   │   └── step5_generate_qrcodes.py ← 生成二维码
│   ├── temp_model/             ← Tripo3D 原始模型临时目录
│   └── pipeline_logs/          ← 运行日志
├── data/
│   ├── building_desc.json   ← 建筑描述数据（手动维护）
│   ├── link_info.json       ← 自动生成的链接数据
│   └── link_info.xlsx       ← 自动生成的 Excel 链接表
├── js/
│   └── model_viewer.js      ← 3D 查看器通用脚本
├── view_build.html          ← 通用3D浏览页模板
├── css/
│   └── style.css             ← 原有样式（保留不动）
└── ... (原有所有 html、videos 等文件全部保留)
```

## 环境要求

- Python 3.8+
- Blender 3.0+（已安装并加入 PATH，或在配置中指定完整路径）
- Node.js（用于运行原有 backend server.js，非本流水线必须）
- 现代浏览器（Chrome/Safari/微信内置浏览器）

## 安装依赖

```bash
cd backend
pip install -r requirements_pipeline.txt
```

## 配置

编辑 `backend/pipeline_config.json`：

1. **Tripo3D API Key**（必须）
   ```json
   "tripo3d": {
     "api_key": "你的实际API Key"
   }
   ```
   获取地址：https://platform.tripo3d.ai/

2. **Blender 路径**（如不在 PATH 中）
   ```json
   "blender": {
     "blender_exe": "C:/Program Files/Blender Foundation/Blender 4.0/blender.exe"
   }
   ```

3. **Web 访问地址**（生成链接用）
   ```json
   "web": {
     "base_url": "http://你的服务器地址"
   }
   ```

## 使用方法

### 一、准备照片

在 `images/raw_photo/` 下按建筑分文件夹存放照片：

```
images/raw_photo/
├── build01/          ← 第一栋建筑
│   ├── photo_01.jpg
│   ├── photo_02.jpg
│   ├── ...（建议至少 8 张环绕拍摄）
│   └── photo_10.jpg
├── build02/          ← 第二栋建筑
│   ├── ...
```

拍摄建议：
- 围绕建筑360度均匀拍摄，间距约30-45度
- 每栋建筑至少8张照片，建议12-20张效果更佳
- 包含建筑整体和局部细节
- 光照均匀，避免逆光和强阴影

### 二、添加建筑描述（可选）

编辑 `data/building_desc.json`，为每栋建筑添加名称和简介：

```json
{
  "build01": {
    "name": "西安城墙",
    "dynasty": "明",
    "location": "陕西西安",
    "level": "全国重点文物保护单位",
    "description": "中国现存规模最大、保存最完整的古代城垣。"
  }
}
```

### 三、运行流水线

```bash
cd backend

# 全流程一键执行
python run_pipeline.py

# 增量模式（跳过已处理过的建筑）
python run_pipeline.py --skip

# 只执行特定步骤
python run_pipeline.py --step 1        # 仅校验照片
python run_pipeline.py --step 2        # 仅建模
python run_pipeline.py --step 3        # 仅优化
python run_pipeline.py --step 4-5      # 仅生成链接+二维码
```

### 四、查看结果

每栋建筑的3D查看链接格式：

```
http://你的地址/view_build.html?model=build01
```

二维码文件保存在 `images/qrcode/build01.png`

Excel 链接表在 `data/link_info.xlsx`

## 单步执行说明

| 步骤 | 脚本 | 功能 |
|------|------|------|
| 1 | `step1_validate_photos.py` | 校验每栋建筑照片数量（不足8张警告） |
| 2 | `step2_tripo3d_modeling.py` | 调用Tripo3D API多图生3D模型 |
| 3 | `step3_blender_optimize.py` | Blender无头模式：减面压缩、修复破面 |
| 4 | `step4_generate_links.py` | 生成访问链接，写入Excel |
| 5 | `step5_generate_qrcodes.py` | 批量生成高清二维码PNG |

## 后续扩容

新增建筑只需：

1. 在 `images/raw_photo/` 新建 `buildXX/` 文件夹
2. 放入环绕实拍照片（≥8张）
3. 在 `data/building_desc.json` 添加描述（可选）
4. 运行 `python run_pipeline.py --skip`

无需修改任何代码。

## 注意事项

- Tripo3D API 为付费接口，请关注配额和费用
- Blender 首次运行需安装 GLTF 导入/导出插件（通常默认已包含）
- 模型文件较大时，建议部署在支持大文件传输的Web服务器上
- 二维码链接中的域名需为实际可访问地址
- 所有原有文件（HTML、CSS、ESP32固件、视频等）均不会被删除或修改
