# 后端 API 文档

基础地址：`http://localhost:3001/api`

除特别说明外，需要登录的接口在请求头携带：

```
Authorization: Bearer <token>
```

## 1. 认证 /auth

| 方法 | 路径 | 说明 | 权限 |
| --- | --- | --- | --- |
| POST | `/auth/login` | 登录，body: `{username, password}` | 公开 |
| POST | `/auth/register` | 注册，body: `{username, password, email?}` | 公开 |
| GET | `/auth/profile` | 当前用户信息 | 登录 |

## 2. 建筑 /buildings

| 方法 | 路径 | 说明 | 权限 |
| --- | --- | --- | --- |
| GET | `/buildings` | 列表，query: `category/province/keyword/page/pageSize`；默认返回数组，传 `page` 时返回 `{items, pagination}` | 公开 |
| GET | `/buildings/:id` | 详情（含 components） | 公开 |
| POST | `/buildings` | 新增 | 管理员 |
| PUT | `/buildings/:id` | 修改 | 管理员 |
| DELETE | `/buildings/:id` | 删除 | 管理员 |
| POST | `/buildings/:id/visit` | 记录访问，body: `{page_url}` | 登录/匿名 |

## 3. 构件 /components

| 方法 | 路径 | 说明 | 权限 |
| --- | --- | --- | --- |
| GET | `/components/building/:buildingId` | 某建筑全部构件 | 公开 |
| GET | `/components/:id` | 构件详情 | 公开 |
| POST | `/components` | 新增 | 管理员 |
| PUT | `/components/:id` | 修改 | 管理员 |
| DELETE | `/components/:id` | 删除 | 管理员 |

## 4. 收藏 /favorites（全部需登录）

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/favorites` | 我的收藏列表 |
| POST | `/favorites/add/:buildingId` | 添加收藏（支持数字 ID 或中文名称） |
| DELETE | `/favorites/remove/:buildingId` | 取消收藏 |
| GET | `/favorites/check/:buildingId` | 是否已收藏 |

## 5. 统计 /stats（全部需管理员）

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/stats` | 总览（建筑数/用户数/收藏数/访问数） |
| GET | `/stats/categories` | 按分类聚合 |
| GET | `/stats/provinces` | 按省份聚合 |
| GET | `/stats/top?limit=10` | 热门建筑 |
| GET | `/stats/trend?days=14` | 访问趋势 |
| GET | `/stats/building/:id` | 单建筑统计 |
| GET | `/stats/favorites-ranking` | 收藏排行 |

## 6. 地图 /map

| 方法 | 路径 | 说明 | 权限 |
| --- | --- | --- | --- |
| GET | `/map/markers` | 全部带坐标建筑标记 | 公开 |
| GET | `/map/state` | 读取地图状态（center/zoom） | 公开 |
| PUT | `/map/state` | 保存地图状态，body: `{center:[lat,lng], zoom, rotation}` | 登录 |
| GET | `/map/charts/:key` | 读取图表配置 | 公开 |
| PUT | `/map/charts/:key` | 保存图表配置，body: `{value}` | 登录 |

## 7. 站点设置 /settings

| 方法 | 路径 | 说明 | 权限 |
| --- | --- | --- | --- |
| GET | `/settings/:key` | 读取配置 | 公开 |
| PUT | `/settings/:key` | 保存配置，body: `{value}` | 登录 |

## 8. 数据导出 /export（需管理员）

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/export/buildings` | 导出建筑 xlsx |
| GET | `/export/components` | 导出构件 xlsx |
| GET | `/export/users` | 导出用户 xlsx |
| GET | `/export/favorites` | 导出收藏 xlsx |
| GET | `/export/visits` | 导出访问记录 xlsx |

## 9. ESP32 智能体 /esp-agent

| 方法 | 路径 | 说明 | 权限 |
| --- | --- | --- | --- |
| GET | `/esp-agent/status` | 服务与在线设备状态 | 公开 |
| POST | `/esp-agent/chat` | AI 问答，body: `{message}` | 公开 |
| GET | `/esp-agent/devices` | 设备列表 | 管理员 |
| GET | `/esp-agent/conversations/:deviceId` | 对话记录 | 管理员 |
| POST | `/esp-agent/send/:deviceId` | 下发消息 | 管理员 |
| POST | `/esp-agent/tts` | 语音合成 | 管理员 |
| GET/POST/PUT/DELETE | `/esp-agent/knowledge` | 知识库管理 | 管理员 |

## 10. 其他

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/health` | 健康检查 |
| GET | `/test` | 连通性测试 |
| POST | `/upload` | 文件上传（管理员，multipart `file` 字段） |
| GET | `/users` | 用户列表（管理员） |
| POST | `/proxy/deepseek` | DeepSeek 代理（防 SSRF） |
| POST | `/proxy/map` | 在线地图代理 |

## 统一响应格式

成功：直接返回业务数据（数组/对象）。
失败：

```json
{ "error": "错误描述", "details": ["可选字段级错误"] }
```

常见错误码：`400` 参数错误、`401` 未登录、`403` 无权限、`404` 不存在、`409` 冲突、`413` 文件过大、`429` 请求频繁、`500` 服务器错误。
