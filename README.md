# AISP - AI Standardized Patient System

[![Version](https://img.shields.io/badge/version-1.0.0-blue.svg)](https://github.com/your-org/aisp)
[![Node.js](https://img.shields.io/badge/Node.js-18+-green.svg)](https://nodejs.org/)
[![Python](https://img.shields.io/badge/Python-3.11+-blue.svg)](https://python.org/)
[![License](https://img.shields.io/badge/license-MIT-yellow.svg)](LICENSE)

AISP（AI Standardized Patient）是一个基于Multi-Agent架构的医患对话培训系统，旨在为医学生提供高质量的沉浸式临床训练体验。

## 🎯 核心功能

### 📚 对话训练核心逻辑
- **实时对话交互**: WebSocket支持的实时医患对话
- **SOAP流程管理**: 完整的病史采集(O)、辅助检查(A)、诊断(P)流程
- **Multi-Agent编排**: 生理中控、心理状态、知识检索三Agent协同工作
- **智能评估**: 6维度实时评分反馈

### 📊 训练记录与评估
- **6维度评分系统**: 
  - 病史采集完整性 (20%)
  - 临床相关性 (15%) 
  - 临床逻辑与思维结构 (20%)
  - 医患沟通能力 (20%)
  - 风险识别与安全意识 (15%)
  - 随访与处置计划 (10%)
- **实时反馈**: 基于用户行为的即时评估
- **详细报告**: 训练过程的可视化分析报告

## 🏗️ 系统架构

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Frontend      │    │   Backend       │    │   AI Service    │
│   (React)       │◄──►│   (Node.js)     │◄──►│   (Python)      │
│                 │    │                 │    │                 │
│ • 学生端界面   │    │ • REST API      │    │ • Multi-Agent   │
│ • 教师端界面   │    │ • WebSocket     │    │ • 评估引擎      │
│ • 实时反馈     │    │ • 业务逻辑      │    │ • 对话生成      │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │                       │
         └───────────────────────┼───────────────────────┘
                                 │
                    ┌─────────────────┐
                    │   Database      │
                    │   (PostgreSQL)  │
                    │                 │
                    │ • 用户数据      │
                    │ • 病例数据      │
                    │ • 训练记录      │
                    │ • 评分数据      │
                    └─────────────────┘
```

## 🚀 快速开始

### 环境要求

- **Node.js**: 18.0+
- **Python**: 3.11+
- **PostgreSQL**: 13+
- **Redis**: 6+

### 安装步骤

#### 1. 克隆项目
```bash
git clone https://github.com/your-org/aisp.git
cd aisp
```

#### 2. 后端服务安装
```bash
# 安装依赖
cd backend
npm install

# 复制环境变量文件
cp .env.example .env

# 编辑配置文件
vim .env
```

#### 3. Python AI服务安装
```bash
# 安装依赖
cd ../python
pip install -r requirements.txt

# 复制环境变量文件
cp .env.example .env

# 编辑配置文件
vim .env
```

#### 4. 数据库初始化
```bash
# 启动PostgreSQL和Redis服务
# 创建数据库
createdb aisp_db

# 运行数据库迁移
cd ../backend
npm run migrate
```

#### 5. 启动服务
```bash
# 启动AI服务 (Python)
cd ../python
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload

# 启动后端API (Node.js)
cd ../backend
npm run dev

# 启动前端 (如果有)
cd ../frontend
npm start
```

## 📖 API文档

### 主要端点

#### 会话管理
- `POST /api/v1/training/sessions` - 创建训练会话
- `GET /api/v1/training/sessions/{id}` - 获取会话信息
- `POST /api/v1/training/sessions/{id}/messages` - 发送消息
- `POST /api/v1/training/sessions/{id}/end` - 结束会话

#### SOAP流程
- `POST /api/v1/training/sessions/{id}/exams` - 提交辅助检查
- `POST /api/v1/training/sessions/{id}/diagnosis` - 提交诊断
- `POST /api/v1/training/sessions/{id}/plan` - 提交处置计划

#### 报告与分析
- `GET /api/v1/training/sessions/{id}/report` - 获取训练报告
- `GET /api/v1/training/students/{id}/sessions` - 获取学生训练记录

### WebSocket通信

```javascript
// 连接WebSocket
const socket = io('ws://localhost:3001', {
  auth: { token: 'jwt_token' },
  query: { sessionId: 'session_id' }
});

// 发送消息
socket.emit('message', {
  type: 'message',
  payload: {
    content: '您好医生，我最近总是口渴',
    message_type: 'question'
  }
});

// 接收响应
socket.on('message', (data) => {
  console.log('AI响应:', data.payload);
});

// 接收评分更新
socket.on('score_update', (data) => {
  console.log('评分更新:', data.payload);
});
```

## 🧪 测试

### 运行单元测试
```bash
# Node.js测试
cd backend
npm test

# Python测试
cd ../python
pytest tests/unit/
```

### 运行集成测试
```bash
# Node.js集成测试
cd backend
npm run test:integration

# Python集成测试
cd ../python
pytest tests/integration/
```

### 测试覆盖率
```bash
# Node.js覆盖率
cd backend
npm run test:coverage

# Python覆盖率
cd ../python
pytest --cov=app --cov-report=html
```

## 📁 项目结构

```
aisp/
├── backend/                 # Node.js后端服务
│   ├── src/
│   │   ├── api/            # API路由和控制器
│   │   ├── models/         # 数据模型
│   │   ├── services/       # 业务逻辑服务
│   │   ├── utils/          # 工具函数
│   │   └── config/         # 配置文件
│   ├── tests/              # 测试文件
│   └── package.json
├── python/                  # Python AI服务
│   ├── src/
│   │   ├── agents/         # Multi-Agent实现
│   │   ├── services/       # AI服务
│   │   └── utils/          # 工具函数
│   ├── tests/              # 测试文件
│   └── pyproject.toml
├── docs/                    # 文档
│   ├── 01_requirements_analysis.md
│   ├── 02_api_design.md
│   └── database_schema.md
├── docker/                  # Docker配置
└── README.md
```

## 🔧 开发指南

### 代码规范

- **JavaScript/TypeScript**: 使用ESLint和Prettier
- **Python**: 使用Black和Flake8
- **提交信息**: 使用Conventional Commits格式

### 分支策略

- `main`: 主分支，生产环境代码
- `develop`: 开发分支
- `feature/*`: 功能分支
- `hotfix/*`: 热修复分支

### 贡献指南

1. Fork项目
2. 创建功能分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 创建Pull Request

## 📈 性能指标

- **AI响应时间**: < 3秒
- **并发会话数**: ≥ 100
- **系统可用性**: 99.9%
- **数据完整性**: 100%

## 🔒 安全考虑

- JWT认证和授权
- 输入验证和清理
- SQL注入防护
- XSS防护
- CORS配置

## 📄 许可证

本项目采用MIT许可证 - 查看 [LICENSE](LICENSE) 文件了解详情。

## 👥 贡献者

- **技术团队**: AISP开发团队
- **产品设计**: 基于飞书PRD需求

## 📞 联系方式

- **项目主页**: https://github.com/your-org/aisp
- **问题反馈**: https://github.com/your-org/aisp/issues
- **邮箱**: aisp-team@example.com

---

**最后更新**: 2026年1月21日

## 🤖 AI服务配置

### 文心一言（Qianfan）API集成

AISP现在使用百度文心一言作为AI提供商，支持OpenAI兼容API。

#### 获取API密钥

1. 访问 [百度千帆控制台](https://console.bce.baidu.com/qianfan/ais/console/apiKey)
2. 注册/登录账号
3. 创建新的API Key
4. 复制API Key用于配置

#### 配置环境变量

在 `python/.env` 文件中添加：

```bash
# Qianfan (Ernie) API Configuration
QIANFAN_API_KEY=your_qianfan_api_key_here
QIANFAN_BASE_URL=https://qianfan.baidubce.com/v2
QIANFAN_MODEL=ernie-x1-turbo-32k
QIANFAN_TEMPERATURE=0.7
QIANFAN_MAX_TOKENS=2000
```

#### 支持的模型

- `ernie-x1-turbo-32k`: 通用对话模型，适合医疗对话
- `ernie-x1-turbo`: 轻量级模型，响应更快
- `ernie-speed-128k`: 高性能模型，支持长文本

#### 测试API连接

运行测试脚本验证配置：

```bash
cd python
python ../test_qianfan_api.py
```

成功输出示例：
```
🚀 Qianfan API Integration Tests
==================================================
🔍 Testing Qianfan API Connection
✅ Qianfan API connection successful!
🤖 Response: 你好！我是文心一言，由百度开发的AI助手...

🏥 Testing Medical Scenario
✅ Patient response generated successfully!
✅ Diagnosis evaluation completed!
📊 Score: 85
```

---

**最后更新**: 2026年1月21日
