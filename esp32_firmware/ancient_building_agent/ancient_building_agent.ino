/**
 * ESP32 古建筑AI智能体固件
 * Ancient Building AI Agent Firmware
 * 
 * 功能:
 * - 电池供电，脱离电脑独立运行
 * - 语音采集与TTS语音播报
 * - WiFi自动连接
 * - TCP与后端通信
 * - 本地离线知识库
 */

#include <WiFi.h>
#include <driver/dac.h>
#include <driver/i2s.h>
#include <HTTPClient.h>
#include <esp_system.h>
#include <nvs_flash.h>
#include <esp_log.h>

// ==================== 配置部分 ====================

// WiFi配置 - 请修改为您的WiFi信息
const char* WIFI_SSID = "Your_WiFi_SSID";
const char* WIFI_PASSWORD = "Your_WiFi_Password";

// 服务器配置
const char* SERVER_IP = "192.168.1.100";  // 修改为后端服务器IP
const uint16_t SERVER_PORT = 3002;

// 设备配置
const char* DEVICE_ID = "ESP32_001";
const char* DEVICE_NAME = "古建筑AI助手";

// 引脚定义
#define POWER_LED_PIN     2
#define STATUS_LED_PIN    4
#define BATTERY_ADC_PIN   34
#define BUTTON_PIN        0

// ==================== 全局变量 ====================

WiFiClient tcpClient;
bool isConnected = false;
bool serverAvailable = false;
unsigned long lastHeartbeat = 0;
String authToken = "";

// 音频配置
#define I2S_WS_PIN        21
#define I2S_SCK_PIN       22
#define I2S_SD_PIN        19
#define SAMPLE_RATE       16000
#define RECORD_TIMEOUT    5000

// ==================== 函数声明 ====================

void setupWifi();
void connectToServer();
void handleServerMessage(String message);
String recordAudio();
void playTTS(String text);
void sendToServer(String data);
bool checkServerAvailability();
void localQuery(String query);
void heartbeat();
void batteryCheck();

// ==================== 本地知识库 ====================

struct KnowledgeItem {
    const char* keywords[3];
    const char* response;
};

const KnowledgeItem localKnowledgeBase[] = {
    {
        {"岳阳楼", "建造", "年代"},
        "岳阳楼始建于东汉末年，历经三国、两晋、南北朝、隋唐、五代、宋、元、明、清等朝代，屡毁屡建，现存建筑为清代重建。"
    },
    {
        {"岳阳楼", "范仲淹", "岳阳楼记"},
        "岳阳楼因范仲淹的《岳阳楼记》而闻名天下。其中“先天下之忧而忧，后天下之乐而乐”成为千古名句。"
    },
    {
        {"故宫", "建造", "年代"},
        "故宫始建于明永乐四年（公元1406年），历时14年建成，是明清两代24位皇帝的皇宫。"
    },
    {
        {"故宫", "面积", "多大"},
        "故宫占地面积约72万平方米，建筑面积约15万平方米，是世界上现存规模最大、保存最为完整的木质结构古建筑群。"
    },
    {
        {"长城", "建造", "朝代"},
        "长城始建于春秋战国时期，秦始皇统一六国后连接并修缮了各国长城，明代进行了大规模修缮，形成了今天看到的样子。"
    },
    {
        {"长城", "长度", "多长"},
        "长城总长超过2万公里，其中明长城全长约8800公里。长城是世界上最长的城墙。"
    },
    {
        {"黄鹤楼", "建造", "年代"},
        "黄鹤楼始建于三国时期，历代屡毁屡建，现存建筑为1985年重建。"
    },
    {
        {"黄鹤楼", "崔颢", "李白"},
        "黄鹤楼因崔颢的《黄鹤楼》诗而闻名，李白也曾登楼题诗，留下'黄鹤楼中吹玉笛，江城五月落梅花'的诗句。"
    },
    {
        {"滕王阁", "建造", "年代"},
        "滕王阁始建于唐代，因王勃的《滕王阁序》而闻名，与岳阳楼、黄鹤楼并称江南三大名楼。"
    },
    {
        {"天坛", "用途", "祭祀"},
        "天坛是明清两代皇帝祭天祈谷的场所，是中国现存规模最大的坛庙建筑群。"
    },
    {
        {"颐和园", "建造", "年代"},
        "颐和园始建于清代乾隆年间，原名清漪园，后被英法联军焚毁，光绪年间重建并改名为颐和园。"
    },
    {
        {"苏州园林", "特点", "风格"},
        "苏州园林以精巧的设计著称，融合了山水、建筑、诗词、书画等多种艺术形式，体现了中国古代园林艺术的最高成就。"
    },
    {
        {"建筑", "结构", "斗拱"},
        "斗拱是中国古代建筑特有的结构构件，位于柱与梁之间，由斗形木块和弓形横木组成，既能承重又能装饰。"
    },
    {
        {"建筑", "屋顶", "样式"},
        "中国古代建筑屋顶样式有硬山、悬山、歇山、庑殿、攒尖等，以庑殿顶级别最高。"
    },
    {
        {"保护", "文物", "单位"},
        "中国古代建筑按保护级别分为全国重点文物保护单位、省级文物保护单位、市县级文物保护单位等。"
    }
};

const int knowledgeBaseSize = sizeof(localKnowledgeBase) / sizeof(KnowledgeItem);

// ==================== 设置 ====================

void setup() {
    Serial.begin(115200);
    Serial.println("ESP32 古建筑AI智能体启动中...");
    
    // 初始化GPIO
    pinMode(POWER_LED_PIN, OUTPUT);
    pinMode(STATUS_LED_PIN, OUTPUT);
    pinMode(BUTTON_PIN, INPUT_PULLUP);
    
    digitalWrite(POWER_LED_PIN, HIGH);
    digitalWrite(STATUS_LED_PIN, LOW);
    
    // 初始化ADC用于电池检测
    analogSetAttenuation(ADC_11db);
    
    // 初始化I2S用于音频采集
    setupI2S();
    
    // 初始化DAC用于TTS输出
    dac_output_enable(DAC_CHANNEL_1);
    dac_output_voltage(DAC_CHANNEL_1, 0);
    
    // 连接WiFi
    setupWifi();
    
    // 连接服务器
    connectToServer();
    
    Serial.println("系统初始化完成！");
    Serial.println("古建筑AI智能体已就绪，请开始对话。");
}

void setupI2S() {
    i2s_config_t i2s_config = {
        .mode = (i2s_mode_t)(I2S_MODE_MASTER | I2S_MODE_RX),
        .sample_rate = SAMPLE_RATE,
        .bits_per_sample = I2S_BITS_PER_SAMPLE_16BIT,
        .channel_format = I2S_CHANNEL_FMT_ONLY_LEFT,
        .communication_format = I2S_COMM_FORMAT_STAND_I2S,
        .intr_alloc_flags = ESP_INTR_FLAG_LEVEL1,
        .dma_buf_count = 8,
        .dma_buf_len = 256,
        .use_apll = false,
        .tx_desc_auto_clear = false,
        .fixed_mclk = 0
    };
    
    i2s_pin_config_t pin_config = {
        .bck_io_num = I2S_SCK_PIN,
        .ws_io_num = I2S_WS_PIN,
        .data_out_num = I2S_PIN_NO_CHANGE,
        .data_in_num = I2S_SD_PIN
    };
    
    i2s_driver_install(I2S_NUM_0, &i2s_config, 0, NULL);
    i2s_set_pin(I2S_NUM_0, &pin_config);
}

// ==================== 主循环 ====================

void loop() {
    // 检查WiFi连接
    if (WiFi.status() != WL_CONNECTED) {
        Serial.println("WiFi断开，重新连接...");
        digitalWrite(STATUS_LED_PIN, LOW);
        setupWifi();
    }
    
    // 检查服务器连接
    if (!isConnected || !tcpClient.connected()) {
        connectToServer();
    }
    
    // 发送心跳包
    if (isConnected && millis() - lastHeartbeat > 30000) {
        heartbeat();
    }
    
    // 检测按钮按下（唤醒词替代方案）
    if (digitalRead(BUTTON_PIN) == LOW) {
        delay(50);
        if (digitalRead(BUTTON_PIN) == LOW) {
            Serial.println("按钮按下，开始录音...");
            digitalWrite(STATUS_LED_PIN, HIGH);
            handleVoiceInput();
            digitalWrite(STATUS_LED_PIN, LOW);
        }
    }
    
    // 接收服务器消息
    if (isConnected && tcpClient.available()) {
        String message = tcpClient.readStringUntil('\n');
        handleServerMessage(message);
    }
    
    // 电池检测
    batteryCheck();
    
    delay(10);
}

// ==================== WiFi连接 ====================

void setupWifi() {
    Serial.println("正在连接WiFi...");
    Serial.println(WIFI_SSID);
    
    WiFi.mode(WIFI_STA);
    WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
    
    int attempts = 0;
    while (WiFi.status() != WL_CONNECTED && attempts < 30) {
        delay(500);
        Serial.print(".");
        attempts++;
        digitalWrite(STATUS_LED_PIN, !digitalRead(STATUS_LED_PIN));
    }
    
    if (WiFi.status() == WL_CONNECTED) {
        Serial.println("\nWiFi连接成功！");
        Serial.print("IP地址: ");
        Serial.println(WiFi.localIP());
        digitalWrite(STATUS_LED_PIN, HIGH);
    } else {
        Serial.println("\nWiFi连接失败，将运行离线模式！");
    }
}

// ==================== TCP服务器连接 ====================

void connectToServer() {
    if (!checkServerAvailability()) {
        Serial.println("服务器不可用，切换到离线模式");
        serverAvailable = false;
        isConnected = false;
        return;
    }
    
    Serial.print("正在连接服务器 ");
    Serial.print(SERVER_IP);
    Serial.print(":");
    Serial.println(SERVER_PORT);
    
    if (tcpClient.connect(SERVER_IP, SERVER_PORT)) {
        Serial.println("服务器连接成功！");
        isConnected = true;
        serverAvailable = true;
        digitalWrite(STATUS_LED_PIN, HIGH);
        
        // 发送注册信息
        String registerMsg = "REGISTER|" + String(DEVICE_ID) + "|" + String(DEVICE_NAME) + "\n";
        tcpClient.print(registerMsg);
        
        lastHeartbeat = millis();
    } else {
        Serial.println("服务器连接失败！");
        isConnected = false;
        serverAvailable = false;
    }
}

bool checkServerAvailability() {
    HTTPClient http;
    String url = "http://" + String(SERVER_IP) + ":3001/api/health";
    
    http.begin(url);
    int httpCode = http.GET();
    http.end();
    
    return httpCode == 200;
}

// ==================== 语音处理 ====================

void handleVoiceInput() {
    Serial.println("开始语音采集...");
    
    // 采集音频
    String audioData = recordAudio();
    
    if (audioData.length() == 0) {
        Serial.println("音频采集失败");
        return;
    }
    
    Serial.println("音频采集完成，正在发送...");
    
    // 发送到服务器
    if (isConnected && serverAvailable) {
        String message = "VOICE|" + String(DEVICE_ID) + "|" + audioData + "\n";
        sendToServer(message);
    } else {
        // 离线模式，使用本地知识库
        Serial.println("离线模式，使用本地知识库...");
        // 这里需要从采集的音频中提取文本进行本地查询
        // 由于离线模式无法进行语音转文字，使用预设的触发语
        localQuery("古建筑");
    }
}

String recordAudio() {
    // I2S音频采集
    uint8_t audioBuffer[1024];
    size_t bytesRead;
    String audioBase64 = "";
    
    unsigned long startTime = millis();
    bool recording = true;
    
    while (recording && millis() - startTime < RECORD_TIMEOUT) {
        if (i2s_read(I2S_NUM_0, audioBuffer, 1024, &bytesRead, portMAX_DELAY) == ESP_OK) {
            // 将原始音频数据转换为Base64（简化处理）
            for (size_t i = 0; i < bytesRead; i += 2) {
                audioBase64 += (char)(audioBuffer[i] & 0xFF);
            }
        }
        
        // 检测静音来结束录音
        int16_t* samples = (int16_t*)audioBuffer;
        int maxSample = 0;
        for (size_t i = 0; i < bytesRead / 2; i++) {
            int16_t sample = abs(samples[i]);
            if (sample > maxSample) maxSample = sample;
        }
        
        if (maxSample < 500 && millis() - startTime > 1000) {
            recording = false;
        }
    }
    
    return audioBase64;
}

// ==================== TTS语音播报 ====================

void playTTS(String text) {
    Serial.println("开始TTS播报...");
    Serial.println(text);
    
    // 使用后端TTS服务
    if (isConnected && serverAvailable) {
        HTTPClient http;
        String url = "http://" + String(SERVER_IP) + ":3001/api/tts";
        
        http.begin(url);
        http.addHeader("Content-Type", "application/json");
        
        String postData = "{\"text\":\"" + text + "\"}";
        int httpCode = http.POST(postData);
        
        if (httpCode == 200) {
            // 获取返回的音频数据并播放
            uint8_t audioData[4096];
            int len = http.getStream().read(audioData, 4096);
            
            if (len > 0) {
                // 通过DAC输出音频
                for (int i = 0; i < len; i += 2) {
                    uint8_t sample = audioData[i] ^ 0x80;  // 转换为单声道
                    dac_output_voltage(DAC_CHANNEL_1, sample);
                    delayMicroseconds(62);  // ~16kHz
                }
            }
        } else {
            Serial.println("TTS请求失败");
        }
        
        http.end();
    } else {
        // 本地TTS提示
        Serial.println("[离线模式] 无法进行语音播报");
    }
}

// ==================== 服务器消息处理 ====================

void handleServerMessage(String message) {
    Serial.print("收到服务器消息: ");
    Serial.println(message);
    
    // 解析消息格式: TYPE|DATA
    int separatorIndex = message.indexOf('|');
    if (separatorIndex == -1) return;
    
    String type = message.substring(0, separatorIndex);
    String data = message.substring(separatorIndex + 1);
    
    if (type == "TEXT") {
        // 文字回复，转换为语音播报
        playTTS(data);
    } else if (type == "KNOWLEDGE") {
        // 知识库查询结果
        playTTS(data);
    } else if (type == "HEARTBEAT_ACK") {
        // 心跳回应
        lastHeartbeat = millis();
    } else if (type == "SYNC_KNOWLEDGE") {
        // 同步知识库更新
        Serial.println("收到知识库更新");
        // 更新本地知识库（简化处理）
    }
}

void sendToServer(String data) {
    if (tcpClient.connected()) {
        tcpClient.print(data);
        lastHeartbeat = millis();
    }
}

void heartbeat() {
    if (tcpClient.connected()) {
        String heartbeatMsg = "HEARTBEAT|" + String(DEVICE_ID) + "|OK\n";
        tcpClient.print(heartbeatMsg);
        lastHeartbeat = millis();
        Serial.println("心跳包已发送");
    }
}

// ==================== 本地知识库查询 ====================

void localQuery(String query) {
    Serial.print("本地查询: ");
    Serial.println(query);
    
    String response = "抱歉，我没有找到相关的古建筑知识。";
    
    // 遍历知识库查找匹配项
    for (int i = 0; i < knowledgeBaseSize; i++) {
        bool match = false;
        for (int j = 0; j < 3; j++) {
            if (query.indexOf(localKnowledgeBase[i].keywords[j]) != -1) {
                match = true;
                break;
            }
        }
        
        if (match) {
            response = localKnowledgeBase[i].response;
            break;
        }
    }
    
    Serial.println("本地回复: " + response);
    playTTS(response);
}

// ==================== 电池检测 ====================

void batteryCheck() {
    static unsigned long lastCheck = 0;
    
    if (millis() - lastCheck > 60000) {  // 每分钟检测一次
        int adcValue = analogRead(BATTERY_ADC_PIN);
        float voltage = adcValue * 3.3 / 4095.0 * 2.0;  // 分压电阻计算
        
        float batteryPercent = (voltage - 3.0) / 1.2 * 100.0;  // 3.0V放电截止，4.2V满电
        if (batteryPercent > 100) batteryPercent = 100;
        if (batteryPercent < 0) batteryPercent = 0;
        
        Serial.print("电池电量: ");
        Serial.print(batteryPercent);
        Serial.println("%");
        
        lastCheck = millis();
    }
}