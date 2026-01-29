# AISP API Documentation

## 📋 文档信息

| 属性 | 内容 |
|------|------|
| **版本** | 1.0.0 |
| **最后更新** | 2026-01-21 |
| **基础URL** | `http://localhost:3001/api/v1/training` |

---

## 🔐 认证

所有API请求都需要Bearer Token认证：

```
Authorization: Bearer <jwt_token>
```

---

## 📚 核心概念

### 会话状态 (Session)

训练会话是学生与AI患者之间的一次完整对话交互。

```json
{
  "id": "session_uuid",
  "student_id": "student_uuid",
  "variant_id": "variant_uuid",
  "status": "in_progress",
  "soap_stage": "S",
  "turn_count": 5,
  "duration_seconds": 180,
  "start_time": "2026-01-21T10:00:00Z"
}
```

### SOAP阶段

| 阶段 | 描述 | 触发条件 |
|-----|------|---------|
| **S** | 病史采集 | 默认起始阶段 |
| **O** | 辅助检查 | 学生主动提出检查 |
| **A** | 诊断分析 | 学生提交诊断 |
| **P** | 处置计划 | 学生制定治疗计划 |

### 评分维度

| 维度 | 权重 | 评估时机 | 评分范围 |
|-----|------|---------|---------|
| 病史采集完整性 | 20% | 实时 | 0-100 |
| 临床相关性 | 15% | 实时 | 0-100 |
| 临床逻辑与思维结构 | 20% | 诊断提交 | 0-100 |
| 医患沟通能力 | 20% | 实时 | 0-100 |
| 风险识别与安全意识 | 15% | 实时 | 0-100 |
| 随访与处置计划 | 10% | 计划提交 | 0-100 |

---

## 🎯 API端点

### 1. 创建训练会话

**POST** `/sessions`

创建新的训练会话。

#### 请求参数

| 参数 | 类型 | 必填 | 描述 |
|-----|------|------|-----|
| `student_id` | string | 是 | 学生ID |
| `variant_id` | string | 否* | 病例变体ID |
| `task_id` | string | 否* | 作业ID |

*注：variant_id和task_id必须提供一个

#### 请求示例

```bash
curl -X POST "http://localhost:3001/api/v1/training/sessions" \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "student_id": "student-123",
    "variant_id": "variant-456"
  }'
```

#### 成功响应 (200)

```json
{
  "success": true,
  "code": 200,
  "message": "会话创建成功",
  "data": {
    "session_id": "session-789",
    "patient_info": {
      "name": "张三",
      "age": 52,
      "gender": "male",
      "chief_complaint": "多饮、多食、多尿2月余"
    },
    "soap_stage": "S",
    "current_stage_progress": 35,
    "initial_scores": {
      "history_completeness": 0,
      "clinical_relevance": 0,
      "clinical_reasoning": 0,
      "communication": 0,
      "risk_awareness": 0,
      "followup_plan": 0
    },
    "websocket_url": "ws://localhost:3001/api/v1/training/ws/sessions/session-789"
  }
}
```

#### 错误响应

**400 Bad Request** - 参数错误
```json
{
  "success": false,
  "code": 400,
  "message": "请求参数错误",
  "errors": [
    {
      "field": "student_id",
      "message": "学生ID不能为空"
    }
  ]
}
```

**409 Conflict** - 已有进行中的会话
```json
{
  "success": false,
  "code": 409,
  "message": "您已有进行中的训练会话，请先结束当前会话",
  "errors": []
}
```

---

### 2. 发送消息

**POST** `/sessions/{session_id}/messages`

向会话发送消息，触发AI响应。

#### 请求参数

| 参数 | 类型 | 必填 | 描述 |
|-----|------|------|-----|
| `content` | string | 是 | 消息内容 (最大1000字符) |
| `message_type` | string | 是 | 消息类型 |
| `metadata` | object | 否 | 附加元数据 |

#### message_type 枚举

| 值 | 描述 |
|---|------|
| `question` | 病史询问 |
| `exam_request` | 检查申请 |
| `diagnosis` | 诊断结论 |
| `plan` | 处置计划 |
| `empathy` | 共情表达 |
| `closure` | 结束会话 |

#### 请求示例

```bash
curl -X POST "http://localhost:3001/api/v1/training/sessions/session-789/messages" \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "content": "您最近有没有家族糖尿病史？",
    "message_type": "question"
  }'
```

#### 成功响应 (200)

```json
{
  "success": true,
  "code": 200,
  "message": "消息处理成功",
  "data": {
    "message_id": "msg-001",
    "response": {
      "id": "msg-002",
      "role": "patient",
      "content": "有的，我父亲就有糖尿病...",
      "timestamp": "2026-01-21T10:05:00Z"
    },
    "scores": {
      "history_completeness": {
        "score": 85,
        "weighted_score": 17,
        "change": "+17"
      },
      "clinical_relevance": {
        "score": 90,
        "weighted_score": 13.5,
        "change": "+13.5"
      }
    },
    "soap_stage": "S",
    "stage_progress": {
      "current": 45,
      "target": 90
    },
    "should_end": false,
    "feedback": "病史采集进度良好，继续询问既往史"
  }
}
```

---

### 3. 提交辅助检查

**POST** `/sessions/{session_id}/exams`

提交辅助检查申请，获取虚拟检查结果。

#### 请求参数

| 参数 | 类型 | 必填 | 描述 |
|-----|------|------|-----|
| `exam_types` | array | 是 | 检查类型列表 |
| `reasoning` | string | 是 | 检查理由 |

#### exam_types 选项

| 值 | 描述 |
|---|------|
| `vital_signs` | 生命体征 |
| `abdominal_palpation` | 腹部触诊 |
| `lung_auscultation` | 肺鸣音听诊 |
| `blood_routine` | 血常规 |
| `blood_glucose` | 血糖检测 |
| `abdominal_ultrasound` | 腹部超声 |
| `hba1c` | 糖化血红蛋白 |
| `lipid_profile` | 血脂四项 |

#### 请求示例

```bash
curl -X POST "http://localhost:3001/api/v1/training/sessions/session-789/exams" \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "exam_types": ["blood_glucose", "hba1c"],
    "reasoning": "患者有多饮多尿症状，需明确血糖控制情况"
  }'
```

#### 成功响应 (200)

```json
{
  "success": true,
  "code": 200,
  "message": "检查申请已提交",
  "data": {
    "exam_results": [
      {
        "type": "blood_glucose",
        "result": "12.5 mmol/L",
        "unit": "mmol/L",
        "reference": "3.9-6.1",
        "status": "abnormal",
        "interpretation": "空腹血糖明显升高"
      },
      {
        "type": "hba1c",
        "result": "9.2%",
        "unit": "%",
        "reference": "4.0-6.0",
        "status": "abnormal",
        "interpretation": "糖化血红蛋白明显升高"
      }
    ],
    "exam_rationale_score": 85,
    "feedback": "检查选择合理，与病情相关性强"
  }
}
```

---

### 4. 提交诊断

**POST** `/sessions/{session_id}/diagnosis`

提交诊断结论和鉴别诊断。

#### 请求参数

| 参数 | 类型 | 必填 | 描述 |
|-----|------|------|-----|
| `primary_diagnosis` | string | 是 | 主要诊断 |
| `differential_diagnoses` | array | 是 | 鉴别诊断列表 |
| `reasoning` | string | 是 | 诊断依据 |

#### 请求示例

```bash
curl -X POST "http://localhost:3001/api/v1/training/sessions/session-789/diagnosis" \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "primary_diagnosis": "2型糖尿病",
    "differential_diagnoses": [
      {
        "diagnosis": "1型糖尿病",
        "probability": 0.1,
        "reasoning": "患者年龄较大，起病隐匿，不符合1型糖尿病特征"
      },
      {
        "diagnosis": "甲状腺功能亢进",
        "probability": 0.05,
        "reasoning": "无明显甲亢症状和体征"
      }
    ],
    "reasoning": "根据患者典型三多一少症状，结合血糖和HbA1c结果，2型糖尿病诊断明确"
  }'
```

#### 成功响应 (200)

```json
{
  "success": true,
  "code": 200,
  "message": "诊断提交成功",
  "data": {
    "diagnosis_score": {
      "primary_accuracy": 90,
      "differential_completeness": 80,
      "reasoning_logic": 85
    },
    "weighted_score": 21.25,
    "soap_stage": "A",
    "feedback": "诊断准确，鉴别诊断考虑周全，建议完善糖尿病并发症筛查"
  }
}
```

---

### 5. 提交处置计划

**POST** `/sessions/{session_id}/plan`

提交治疗处置计划。

#### 请求参数

| 参数 | 类型 | 必填 | 描述 |
|-----|------|------|-----|
| `medications` | array | 是 | 药物治疗方案 |
| `lifestyle_guidance` | array | 是 | 生活方式指导 |
| `patient_education` | string | 是 | 患者教育内容 |
| `followup` | object | 是 | 随访安排 |

#### 请求示例

```bash
curl -X POST "http://localhost:3001/api/v1/training/sessions/session-789/plan" \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "medications": [
      {
        "name": "二甲双胍",
        "dosage": "500mg",
        "frequency": "每日2次",
        "duration": "长期",
        "target": "控制血糖"
      }
    ],
    "lifestyle_guidance": [
      "饮食控制（低GI饮食）",
      "规律运动（每周150分钟）",
      "血糖监测（每日4次）"
    ],
    "patient_education": "糖尿病是一种慢性病，需要长期管理...",
    "followup": {
      "next_visit": "2周后复查HbA1c",
      "monitoring": "每周监测血糖，记录血糖日记",
      "emergency_plan": "如出现低血糖症状，及时进食并联系医生"
    }
  }'
```

#### 成功响应 (200)

```json
{
  "success": true,
  "code": 200,
  "message": "处置计划提交成功",
  "data": {
    "plan_score": {
      "medication_rationality": 85,
      "education_completeness": 90,
      "followup_reasonableness": 80
    },
    "weighted_score": 8.5,
    "soap_stage": "P",
    "feedback": "计划完整，建议增加低血糖处理细节"
  }
}
```

---

### 6. 结束会话

**POST** `/sessions/{session_id}/end`

结束训练会话。

#### 请求参数

| 参数 | 类型 | 必填 | 描述 |
|-----|------|------|-----|
| `end_type` | string | 是 | 结束类型 |
| `student_feedback` | string | 否 | 学生反馈 |

#### end_type 枚举

| 值 | 描述 |
|---|------|
| `voluntary` | 学生主动结束 |
| `normal` | 正常完成所有流程 |
| `timeout` | 超时（时间/回合） |
| `abnormal` | 异常结束 |

#### 请求示例

```bash
curl -X POST "http://localhost:3001/api/v1/training/sessions/session-789/end" \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "end_type": "normal",
    "student_feedback": "收获很大，对糖尿病问诊有了更系统的认识"
  }'
```

#### 成功响应 (200)

```json
{
  "success": true,
  "code": 200,
  "message": "会话已结束",
  "data": {
    "session_summary": {
      "session_id": "session-789",
      "total_turns": 18,
      "duration_seconds": 720,
      "soap_stage": "P",
      "end_reason": "正常完成所有流程",
      "end_timestamp": "2026-01-21T10:42:00Z"
    },
    "final_scores": {
      "history_completeness": {
        "raw_score": 88,
        "weighted_score": 17.6
      },
      "clinical_relevance": {
        "raw_score": 92,
        "weighted_score": 13.8
      },
      "clinical_reasoning": {
        "raw_score": 85,
        "weighted_score": 17
      },
      "communication": {
        "raw_score": 90,
        "weighted_score": 18
      },
      "risk_awareness": {
        "raw_score": 80,
        "weighted_score": 12
      },
      "followup_plan": {
        "raw_score": 85,
        "weighted_score": 8.5
      }
    },
    "total_weighted_score": 86.9,
    "grade": "良好",
    "ranking_percentile": 75,
    "strengths": [
      "病史采集完整，询问系统",
      "医患沟通良好，表达有同理心",
      "鉴别诊断思路清晰"
    ],
    "improvements": [
      "加强对慢性并发症的问诊",
      "处置计划可更详细"
    ],
    "recommendations": [
      "推荐阅读糖尿病诊疗指南",
      "建议练习更多代谢性疾病病例"
    ]
  }
}
```

---

### 7. 获取训练报告

**GET** `/sessions/{session_id}/report`

获取训练会话的详细报告。

#### 请求示例

```bash
curl -X GET "http://localhost:3001/api/v1/training/sessions/session-789/report" \
  -H "Authorization: Bearer <token>"
```

#### 成功响应 (200)

```json
{
  "success": true,
  "code": 200,
  "data": {
    "report_id": "rpt-001",
    "session_id": "session-789",
    "generated_at": "2026-01-21T10:42:00Z",

    "patient_info": {
      "name": "张三",
      "age": 52,
      "gender": "male",
      "chief_complaint": "多饮、多食、多尿2月余"
    },

    "training_info": {
      "duration_minutes": 12,
      "total_turns": 18,
      "soap_stages_completed": ["S", "O", "A", "P"],
      "variant_difficulty": "intermediate"
    },

    "scores": {
      "radar_chart_data": {
        "labels": [
          "病史采集完整性",
          "临床相关性",
          "临床逻辑",
          "医患沟通",
          "风险识别",
          "处置计划"
        ],
        "datasets": [{
          "label": "本次训练",
          "data": [88, 92, 85, 90, 80, 85],
          "backgroundColor": "rgba(54, 162, 235, 0.2)"
        }]
      },
      "dimension_details": [
        {
          "name": "病史采集完整性",
          "score": 88,
          "weight": 20,
          "weighted_score": 17.6,
          "feedback": "采集完整，涵盖主诉、现病史、既往史等"
        }
      ],
      "total_score": 86.9,
      "grade": "良好"
    },

    "detailed_analysis": {
      "conversation_flow": "整体流畅，逻辑清晰",
      "question_quality": "问题设计合理，紧扣主题",
      "communication_style": "使用开放式问题，善于倾听"
    },

    "suggestions": [
      "加强对慢性并发症的问诊",
      "建议完善鉴别诊断的排除依据"
    ]
  }
}
```

---

## 🔌 WebSocket API

### 连接建立

```javascript
const socket = io('ws://localhost:3001/api/v1/training/ws/sessions/{session_id}', {
  auth: { token: 'jwt_token' },
  query: { sessionId: 'session_id' }
});
```

### 事件类型

#### 客户端发送事件

**message** - 发送消息
```json
{
  "type": "message",
  "payload": {
    "content": "您好，我是医生",
    "message_type": "question"
  }
}
```

#### 服务器推送事件

**message** - AI回复
```json
{
  "type": "message",
  "payload": {
    "id": "msg-001",
    "role": "patient",
    "content": "您好医生",
    "timestamp": "2026-01-21T10:00:00Z",
    "scores": {
      "history_completeness": 10,
      "clinical_relevance": 15
    },
    "soap_stage": "S",
    "should_end": false
  }
}
```

**score_update** - 评分更新
```json
{
  "type": "score_update",
  "payload": {
    "dimension": "history_completeness",
    "raw_score": 85,
    "weighted_score": 17,
    "previous_total": 0,
    "current_total": 17,
    "feedback_message": "病史采集进度提升至45%",
    "timestamp": "2026-01-21T10:05:00Z"
  }
}
```

**stage_change** - SOAP阶段变化
```json
{
  "type": "stage_change",
  "payload": {
    "previous_stage": "S",
    "current_stage": "O",
    "trigger": "student_initiated",
    "message": "学生提出进行体格检查",
    "timestamp": "2026-01-21T10:10:00Z"
  }
}
```

**feedback** - 实时反馈
```json
{
  "type": "feedback",
  "payload": {
    "message": "询问系统，建议继续询问家族史",
    "type": "info"
  }
}
```

**ending_warning** - 结束提醒
```json
{
  "type": "ending_warning",
  "payload": {
    "reason": "coverage >= 90%",
    "message": "病史采集已足够完整，可以考虑结束会话"
  }
}
```

**session_end** - 会话结束
```json
{
  "type": "session_end",
  "payload": {
    "reason": "normal_completion",
    "final_scores": { /* 最终评分 */ },
    "report_url": "/api/v1/training/sessions/session-789/report"
  }
}
```

**error** - 错误通知
```json
{
  "type": "error",
  "payload": {
    "message": "处理消息时出错",
    "error": "AI服务暂时不可用"
  }
}
```

---

## 📊 错误码参考

| 错误码 | HTTP状态 | 描述 |
|-------|---------|------|
| 400 | Bad Request | 请求参数错误 |
| 401 | Unauthorized | 未认证或token过期 |
| 403 | Forbidden | 无权限访问 |
| 404 | Not Found | 资源不存在 |
| 409 | Conflict | 资源冲突 |
| 422 | Unprocessable Entity | 业务逻辑错误 |
| 500 | Internal Server Error | 服务器内部错误 |
| 503 | Service Unavailable | 服务不可用 |

---

## 📈 性能指标

- **响应时间**: API响应 < 500ms，AI响应 < 3000ms
- **并发支持**: 支持100+并发会话
- **可用性**: 99.9% SLA
- **数据完整性**: 100% 训练数据不丢失

---

## 🔒 安全说明

- 所有API请求需要JWT认证
- 输入数据经过验证和清理
- SQL注入和XSS防护
- CORS策略限制跨域访问

---

**API版本**: v1.0
**最后更新**: 2026-01-21
