# ESP32 古建筑AI智能体固件

## 文件说明
- `ancient_building_agent/ancient_building_agent.ino` - 主程序
- `ancient_building_agent/config.h` - 配置文件
- `ancient_building_agent/knowledge_base.h` - 本地知识库
- `ancient_building_agent/wifi_manager.h` - WiFi管理
- `ancient_building_agent/tts_engine.h` - TTS引擎
- `ancient_building_agent/tcp_client.h` - TCP客户端

## 硬件接线

| ESP32 GPIO | 模块 | 功能 |
|------------|------|------|
| GPIO 21 | SDA (I2C) | MAX9814咪头 |
| GPIO 22 | SCL (I2C) | MAX9814咪头 |
| GPIO 25 | DAC | PAM8403功放输入 |
| GPIO 26 | GPIO26 | 电池电量检测 (ADC) |
| GPIO 34 | ADC1_CH6 | TP4056电量信号 |
| GPIO 35 | ADC1_CH7 | 状态指示LED |

## 使用方式

1. 安装 Arduino IDE 或 PlatformIO
2. 安装 esp32 开发板支持:
   - Arduino IDE: 通过 Boards Manager 安装 esp32 by Espressif Systems
   - PlatformIO: 使用 espressif32 开发平台

3. 配置 WiFi 信息 (在 config.h 中修改):
```cpp
const char* WIFI_SSID = "你的WiFi名称";
const char* WIFI_PASSWORD = "你的WiFi密码";
const char* SERVER_IP = "后端服务器IP";
const uint16_t SERVER_PORT = 3002;
```

4. 配置后端服务器地址为 ESP32 将要连接的电脑IP

5. 编译并上传到 ESP32

6. 连接硬件:
   - MAX9814 咪头连接到 ESP32 的 I2S 接口
   - PAM8403 功放连接到 ESP32 的 DAC 输出 (GPIO 25)
   - 锂电池通过 TP4056 连接到 ESP32 的 5V 和 GND

## 工作模式

### 联网模式
1. ESP32 上电后自动连接 WiFi
2. 建立与后端的 TCP 连接
3. 采集语音并发送到后端
4. 接收后端返回的文字，通过 TTS 播放

### 离线模式
1. 检测到无法连接服务器时自动切换
2. 使用本地知识库进行基础问答
3. 通过本地 TTS 播放回复

## 电池供电

- 锂电池: 3.7V 锂电池 (建议容量 2000mAh 以上)
- TP4056: 充放电管理模块，稳压至 5V
- 预计续航: 4-6小时连续使用