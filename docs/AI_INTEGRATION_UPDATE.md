# AISP AI集成更新 - 文心一言API

## 📋 更新概述

| 更新时间 | 2026-01-21 |
|---------|-----------|
| **更新内容** | 从Mock响应切换到真实的文心一言API |
| **AI提供商** | 百度文心一言 (Qianfan API) |
| **兼容性** | OpenAI API格式 |

---

## 🔄 主要变更

### 1. 添加OpenAI SDK依赖

**文件**: `python/requirements.txt`
```diff
+ # OpenAI SDK for Qianfan API
+ openai>=1.0.0
```

### 2. 配置文心一言API

**文件**: `python/app/core/config.py`
```python
# Qianfan (Ernie) Configuration - OpenAI Compatible
qianfan_api_key: str
qianfan_base_url: str = "https://qianfan.baidubce.com/v2"
qianfan_model: str = "ernie-x1-turbo-32k"
qianfan_temperature: float = 0.7
qianfan_max_tokens: int = 2000
```

**文件**: `python/.env.example`
```bash
# Qianfan (Ernie) API Configuration
QIANFAN_API_KEY=your_qianfan_api_key_here
QIANFAN_BASE_URL=https://qianfan.baidubce.com/v2
QIANFAN_MODEL=ernie-x1-turbo-32k
QIANFAN_TEMPERATURE=0.7
QIANFAN_MAX_TOKENS=2000
```

### 3. 创建LLM客户端

**文件**: `python/app/core/llm_client.py`

新创建的LLM客户端，封装文心一言API调用：

- ✅ **患者响应生成**: `generate_patient_response()`
- ✅ **诊断评估**: `evaluate_medical_action("diagnosis")`
- ✅ **检查评估**: `evaluate_medical_action("exam")`
- ✅ **计划评估**: `evaluate_medical_action("plan")`
- ✅ **通用对话**: `chat_completion()`

### 4. 更新Director Agent

**文件**: `python/src/agents/director.py`

```diff
- # 简化版本 - 实际应调用LLM生成自然语言响应
+ # 使用真实的LLM调用生成自然语言响应
+ response = await llm_client.generate_patient_response(...)
```

### 5. 更新AI服务

**文件**: `python/src/services/ai_service.py`

```diff
- # 简化版本 - 实际应调用AI评估
+ # 调用LLM评估
+ evaluation = await llm_client.evaluate_medical_action(...)
```

---

## 🤖 文心一言API配置

### 获取API密钥

1. **访问控制台**: https://console.bce.baidu.com/qianfan/ais/console/apiKey
2. **创建API Key**: 点击"创建API Key"
3. **复制密钥**: 保存生成的API Key

### 环境变量配置

```bash
# python/.env
QIANFAN_API_KEY=your_actual_api_key_here
QIANFAN_BASE_URL=https://qianfan.baidubce.com/v2
QIANFAN_MODEL=ernie-x1-turbo-32k
QIANFAN_TEMPERATURE=0.7
QIANFAN_MAX_TOKENS=2000
```

### 支持的模型

| 模型 | 描述 | 适用场景 |
|-----|------|---------|
| `ernie-x1-turbo-32k` | 通用对话模型 | 医疗对话训练 ⭐ |
| `ernie-x1-turbo` | 轻量级模型 | 快速响应 |
| `ernie-speed-128k` | 高性能模型 | 长文本处理 |

---

## 🧪 测试验证

### 运行测试

```bash
# 完整测试
python3 test_qianfan_api.py

# 或使用设置脚本
chmod +x setup_and_test.sh
./setup_and_test.sh
```

### 预期测试结果

```
🚀 Qianfan API Integration Tests
✅ Qianfan API connection successful!
🤖 Response: 你好！我是文心一言...

🏥 Testing Medical Scenario  
✅ Patient response generated successfully!
✅ Diagnosis evaluation completed!
📊 Score: 85
```

---

## 🎯 AI功能增强

### 患者响应生成

**之前 (Mock)**:
```python
return "好的，我明白了。请继续。"
```

**现在 (真实AI)**:
```python
response = await llm_client.generate_patient_response(
    user_input=user_input,
    patient_profile=patient_data,
    session_context=context,
    soap_stage=current_stage
)
# 返回: "医生，我最近确实总是觉得口渴，喝很多水也不解渴..."
```

### 智能评估

**诊断评估示例**:
```json
{
  "primary_accuracy": 90,
  "differential_completeness": 85,
  "reasoning_logic": 88,
  "weighted_score": 88,
  "feedback": "主要诊断准确，鉴别诊断考虑周全，建议补充并发症评估"
}
```

### Multi-Agent协作

```
用户提问 → 三个Agent并行分析 → LLM生成自然响应
    ↓              ↓                      ↓
🤖 PhysioGuard 🧠 PsychoGuard      🤖 文心一言生成患者回复
📊 KnowledgeRetriever
```

---

## 🔧 使用指南

### 1. 配置API密钥

```bash
# 编辑环境变量
vim python/.env

# 添加密钥
QIANFAN_API_KEY=your_qianfan_api_key_here
```

### 2. 启动服务

```bash
# 激活Python环境
cd python
source venv/bin/activate

# 启动AI服务
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

### 3. 测试API

```bash
# 健康检查
curl http://localhost:8000/api/v1/health

# 测试对话
curl -X POST "http://localhost:8000/api/v1/orchestrate" \
  -H "Content-Type: application/json" \
  -d '{
    "user_input": "您好，我是医生",
    "session_state": {
      "soap_stage": "S",
      "turn_count": 1,
      "coverage": 0.1
    },
    "variant_data": {
      "patient_info": {"name": "张三", "chief_complaint": "多饮多尿"},
      "personality": {"baseline_emotion": "cooperative"},
      "medical_info": {"diagnosis": "2型糖尿病"}
    }
  }'
```

---

## 📊 性能对比

| 指标 | 之前 (Mock) | 现在 (文心一言) |
|-----|------------|----------------|
| **响应质量** | 固定模板 | 智能生成，自然流畅 |
| **评估准确性** | 固定分数 | AI分析，动态评估 |
| **语言理解** | 无 | 支持上下文理解 |
| **个性化** | 有限 | 基于患者性格定制 |
| **SOAP流程** | 手动判断 | AI理解阶段转换 |

---

## 🚨 注意事项

### API限额
- **免费额度**: Qianfan提供免费额度用于测试
- **付费升级**: 超出限额后需要付费
- **监控用量**: 定期检查API调用次数

### 错误处理
- ✅ **网络错误**: 自动重试机制
- ✅ **API限额**: 降级到默认响应
- ✅ **解析错误**: JSON解析失败时使用默认值
- ✅ **超时控制**: 30秒超时限制

### 安全考虑
- 🔒 **密钥安全**: 不要在代码中硬编码API密钥
- 🔒 **环境隔离**: 不同环境使用不同密钥
- 🔒 **日志清理**: 不要在日志中输出敏感信息

---

## 🎉 更新总结

✅ **从Mock到真实AI**: 完全替换模拟响应为文心一言API
✅ **智能对话生成**: 患者回复现在基于真实AI理解
✅ **专业评估**: 诊断、检查、计划评估使用AI分析
✅ **OpenAI兼容**: 标准API格式，易于维护
✅ **测试验证**: 完整的集成测试确保功能正常
✅ **文档完善**: 详细的配置和使用指南

**AISP现在具备了生产级的AI对话能力！**

---

**更新时间**: 2026-01-21
**AI提供商**: 百度文心一言 (Qianfan API)
**兼容格式**: OpenAI API v1
