/**
 * ESP32 古建筑AI智能体 - 配置文件
 */

#ifndef CONFIG_H
#define CONFIG_H

// ==================== WiFi 配置 ====================
// 请修改为您的WiFi账号密码
#define WIFI_SSID       "Your_WiFi_SSID"
#define WIFI_PASSWORD   "Your_WiFi_Password"

// ==================== 服务器配置 ====================
// 后端服务器地址（电脑的IP地址）
#define SERVER_HOST     "192.168.1.100"
#define SERVER_PORT     3002
#define HTTP_PORT       3001

// ==================== 设备信息 ====================
#define DEVICE_ID       "ESP32_ANCIENT_001"
#define DEVICE_NAME     "古建筑AI助手"
#define DEVICE_VERSION  "1.0.0"

// ==================== GPIO 引脚配置 ====================

// 电源管理
#define POWER_LED_PIN       2       // 电源指示灯
#define STATUS_LED_PIN      4       // 状态指示灯
#define BATTERY_ADC_PIN    34      // 电池电量检测 ADC
#define CHARGING_PIN        35      // 充电状态检测

// 音频接口 (I2S)
#define I2S_WS_PIN          21      // I2S Word Select
#define I2S_SCK_PIN         22      // I2S Serial Clock
#define I2S_SD_PIN          19      // I2S Serial Data (输入)
#define I2S_PORT           I2S_NUM_0

// DAC 输出 (用于TTS)
#define DAC_OUTPUT_PIN      25      // DAC1 输出 (GPIO25)

// 按键
#define WAKE_BUTTON_PIN     0       // 唤醒按钮

// ==================== 音频配置 ====================
#define SAMPLE_RATE         16000   // 采样率 16kHz
#define RECORD_SECONDS      5       // 最大录音时长
#define SILENCE_THRESHOLD   500     // 静音检测阈值

// ==================== 电池配置 ====================
#define BATTERY_MAX_VOLTAGE    4.2f  // 锂电池满电电压
#define BATTERY_MIN_VOLTAGE    3.0f  // 锂电池欠压电压
#define BATTERY_ADC_ATTEN      ADC_11db  // ADC衰减

// ==================== ESP32 配置 ====================
#define ESP32_CORE_FREQUENCY   240    // CPU频率 MHz
#define WDT_TIMEOUT           3000   // 看门狗超时 ms

// ==================== 常量 ====================
#define MAX_RECONNECT_ATTEMPTS    10
#define HEARTBEAT_INTERVAL        30000   // 心跳间隔 ms
#define SERVER_TIMEOUT            5000    // 服务器超时 ms

#endif // CONFIG_H