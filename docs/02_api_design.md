# API设计规范

## 📋 文档信息

| 属性 | 内容 |
|------|------|
| **模块名称** | 对话训练核心逻辑 & 训练记录评估 |
| **版本** | 1.0 |
| **创建日期** | 2026-01-21 |

---

## 1. API概览

### 1.1 基础信息

| 属性 | 值 |
|------|-----|
| **基础路径** | `/api/v1/training` |
| **协议** | HTTP REST + WebSocket |
| **认证方式** | Bearer Token (JWT) |
| **数据格式** | JSON |

### 1.2 端点总览

| 方法 | 路径 | 功能 | 优先级 |
|-----|------|------|-------|
| POST | `/sessions` | 开始训练会话 | P0 |
| GET | `/sessions/{id}` | 获取会话信息 | P1 |
| WS | `/ws/sessions/{id}` | WebSocket连接 | P0 |
| POST | `/sessions/{id}/messages` | 发送消息 | P0 |
| POST | `/sessions/{id}/exams` | 申请辅助检查 | P1 |
| POST | `/sessions/{id}/diagnosis` | 提交诊断 | P1 |
| POST | `/sessions/{id}/plan` | 提交处置计划 | P1 |
| POST | `/sessions/{id}/end` | 结束会话 | P0 |
| GET | `/sessions/{id}/report` | 获取训练报告 | P1 |
| GET | `/sessions/{id}/history` | 获取对话历史 | P1 |
| GET | `/students/{id}/sessions` | 获取学生训练记录 | P1 |

---

## 2. 详细API定义

### 2.1 开始训练会话

**POST** `/api/v1/training/sessions`

#### 请求参数

| 参数名 | 类型 | 必填 | 描述 |
|-------|------|------|------|
| student_id | UUID | 是 | 学生ID |
| variant_id | UUID | 否* | 病例变体ID（与task_id二选一） |
| task_id | UUID | 否* | 作业ID（与variant_id二选一） |

*注：variant_id和task_id必须提供一个

#### 请求示例
```json
{
  "student_id": "550e8400-e29b-41d4-a716-446655440000",
  "task_id": "660e8400-e29b-41d4-a716-446655440001"
}
```

#### 成功响应 (200 OK)
```json
{
  "success": true,
  "code": 200,
  "message": "会话创建成功",
  "data": {
    "session_id": "770e8400-e29b-41d4-a716-446655440002",
    "patient_info": {
      "name": "张三",
      "age": 52,
      "gender": "male",
      "chief_complaint": "多饮、多食、多尿2月余"
    },
    "soap_stage": "S",
    "current_stage_progress": 35,
    "initial_scores": {
      "history_completeness": {
        "score": 0,
        "weight": 0.20,
        "weighted_score": 0
      },
      "clinical_relevance": {
        "score": 0,
        "weight": 0.15,
        "weighted_score": 0
      },
      "clinical_reasoning": {
        "score": 0,
        "weight": 0.20,
        "weighted_score": 0
      },
      "communication": {
        "score": 0,
        "weight": 0.20,
        "weighted_score": 0
      },
      "risk_awareness": {
        "score": 0,
        "weight": 0.15,
        "weighted_score": 0
      },
      "followup_plan": {
        "score": 0,
        "weight": 0.10,
        "weighted_score": 0
      }
    },
    "total_weighted_score": 0,
    "websocket_url": "ws://localhost:3001/api/v1/training/ws/sessions/770e8400-e29b-41d4-a716-446655440002",
    "config": {
      "max_turns": 30,
      "max_duration_minutes": 15,
      "ending_conditions": [
        "coverage >= 90%",
        "all SOAP stages completed",
        "student initiated end",
        "30 turns reached",
        "15 minutes reached"
      ]
    }
  }
}
```

#### 错误响应
```json
{
  "success": false,
  "code": 400,
  "message": "参数错误：必须提供variant_id或task_id",
  "errors": []
}
```

```json
{
  "success": false,
  "code": 403,
  "message": "您已有进行中的训练会话，请先结束当前会话",
  "errors": []
}
```

---

### 2.2 WebSocket实时通信

**WS** `/api/v1/training/ws/sessions/{session_id}`

#### 连接参数

| 参数 | 类型 | 描述 |
-|------|------|
| token|---- | string | JWT认证令牌 |
| student_id | UUID | 学生ID |

#### 消息格式

**客户端发送 → 服务器**

```json
{
  "type": "message",
  "payload": {
    "content": "请问您有没有家族糖尿病史？",
    "message_type": "question"
  }
}
```

**服务器返回 → 客户端**

```json
{
  "type": "message",
  "payload": {
    "id": "msg-001",
    "role": "patient",
    "content": "有的，我父亲也有糖尿病...",
    "timestamp": "2026-01-21T10:30:00Z",
    "scores": {
      "history_completeness": {
        "score": 85,
        "weighted_score": 17,
        "feedback": "家族史采集完整"
      }
    },
    "soap_stage": "S",
    "should_end": false
  }
}
```

#### WebSocket事件类型

| 事件类型 | 方向 | 描述 |
|---------|------|------|
| `message` | 双向 | 对话消息 |
| `score_update` | 服务器→客户端 | 评分更新通知 |
| `stage_change` | 服务器→客户端 | SOAP阶段变化 |
| `feedback` | 服务器→客户端 | 实时反馈 |
| `ending_warning` | 服务器→客户端 | 即将结束提醒 |
| `session_end` | 服务器→客户端 | 会话结束事件 |
| `error` | 服务器→客户端 | 错误通知 |

#### 评分更新事件

```json
{
  "type": "score_update",
  "payload": {
    "dimension": "history_completeness",
    "raw_score": 85,
    "weighted_score": 17,
    "previous_total": 0,
    "current_total": 17,
    "feedback_message": "家族史采集完整 (+5%)",
    "timestamp": "2026-01-21T10:30:00Z"
  }
}
```

#### SOAP阶段变化事件

```json
{
  "type": "stage_change",
  "payload": {
    "previous_stage": "S",
    "current_stage": "O",
    "trigger": "student_initiated",
    "message": "学生提出进行体格检查",
    "timestamp": "2026-01-21T10:35:00Z"
  }
}
```

---

### 2.3 发送消息

**POST** `/api/v1/training/sessions/{session_id}/messages`

#### 请求参数

| 参数名 | 类型 | 必填 | 描述 |
|-------|------|------|------|
| content | string | 是 | 消息内容（最大1000字符） |
| message_type | string | 是 | 消息类型 |
| metadata | object | 否 | 附加信息 |

#### message_type枚举

| 值 | 描述 |
|---|------|
| `question` | 病史询问 |
| `exam_request` | 检查申请 |
| `diagnosis` | 诊断结论 |
| `plan` | 处置计划 |
| `empathy` | 共情表达 |
| `closure` | 结束会话 |

#### 请求示例
```json
{
  "content": "让我为您进行一下体格检查，请躺下",
  "message_type": "exam_request",
  "metadata": {
    "exam_types": ["abdominal_palpation", "vital_signs"]
  }
}
```

#### 成功响应 (200 OK)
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
      "content": "好的，医生。我躺好了。",
      "timestamp": "2026-01-21T10:32:00Z"
    },
    "scores": {
      "history_completeness": {
        "score": 45,
        "weighted_score": 9,
        "change": "+9"
      },
      "clinical_relevance": {
        "score": 90,
        "weighted_score": 13.5,
        "change": "+2.5"
      }
    },
    "soap_stage": "S",
    "stage_progress": {
      "current": 45,
      "target": 90
    },
    "should_end": false,
    "feedback": "检查申请合理，建议继续采集现病史"
  }
}
```

---

### 2.4 提交辅助检查

**POST** `/api/v1/training/sessions/{session_id}/exams`

#### 请求参数

| 参数名 | 类型 | 必填 | 描述 |
|-------|------|------|------|
| exam_types | array | 是 | 检查类型列表 |
| reasoning | string | 是 | 检查理由 |

#### exam_types枚举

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
```json
{
  "exam_types": ["blood_glucose", "hba1c"],
  "reasoning": "患者有多饮多尿症状，需明确血糖控制情况"
}
```

#### 成功响应 (200 OK)
```json
{
  "success": true,
  "code": 200,
  "message": "检查申请已提交",
  "data": {
    "exam_results": [
      {
        "type": "blood_glucose",
        "result": "空腹血糖 12.5 mmol/L",
        "unit": "mmol/L",
        "reference": "3.9-6.1",
        "status": "abnormal"
      },
      {
        "type": "hba1c",
        "result": "HbA1c 9.2%",
        "unit": "%",
        "reference": "4.0-6.0",
        "status": "abnormal"
      }
    ],
    "exam_rationale_score": 85,
    "feedback": "检查选择合理，与主诉密切相关"
  }
}
```

---

### 2.5 提交诊断

**POST** `/api/v1/training/sessions/{session_id}/diagnosis`

#### 请求参数

| 参数名 | 类型 | 必填 | 描述 |
|-------|------|------|------|
| primary_diagnosis | string | 是 | 主要诊断 |
| differential_diagnoses | array | 是 | 鉴别诊断列表 |
| reasoning | string | 是 | 诊断依据 |

#### differential_diagnoses结构

| 字段 | 类型 | 描述 |
|-----|------|------|
| diagnosis | string | 鉴别诊断名称 |
| probability | number | 可能性 (0-1) |
| reasoning | string | 鉴别理由 |

#### 请求示例
```json
{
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
}
```

#### 成功响应 (200 OK)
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
    "weighted_score": 21.25,  // 85 × 20%
    "soap_stage": "A",
    "feedback": "诊断准确，鉴别诊断考虑周全，建议完善糖尿病并发症筛查"
  }
}
```

---

### 2.6 提交处置计划

**POST** `/api/v1/training/sessions/{session_id}/plan`

#### 请求参数

| 参数名 | 类型 | 必填 | 描述 |
|-------|------|------|------|
| medications | array | 是 | 药物治疗方案 |
| lifestyle_guidance | array | 是 | 生活方式指导 |
| patient_education | string | 是 | 患者教育内容 |
| followup | object | 是 | 随访安排 |

#### medications结构

| 字段 | 类型 | 描述 |
|-----|------|------|
| name | string | 药品名称 |
| dosage | string | 用法用量 |
| frequency | string | 频次 |
| duration | string | 疗程 |
| target | string | 治疗目标 |

#### followup结构

| 字段 | 类型 | 描述 |
|-----|------|------|
| next_visit | string | 复诊时间 |
| monitoring | string | 监测计划 |
| emergency_plan | string | 紧急情况处理 |

#### 请求示例
```json
{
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
}
```

#### 成功响应 (200 OK)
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
    "weighted_score": 8.5,  // 85 × 10%
    "soap_stage": "P",
    "feedback": "计划完整，建议增加低血糖处理细节"
  }
}
```

---

### 2.7 结束会话

**POST** `/api/v1/training/sessions/{session_id}/end`

#### 请求参数

| 参数名 | 类型 | 必填 | 描述 |
|-------|------|------|------|
| end_type | string | 是 | 结束类型 |
| student_feedback | string | 否 | 学生反馈 |

#### end_type枚举

| 值 | 描述 |
|---|------|
| `voluntary` | 学生主动结束 |
| `normal` | 正常完成所有流程 |
| `timeout` | 超时（时间/回合） |
| `abnormal` | 异常结束 |

#### 请求示例
```json
{
  "end_type": "normal",
  "student_feedback": "收获很大，对糖尿病问诊有了更系统的认识"
}
```

#### 成功响应 (200 OK)
```json
{
  "success": true,
  "code": 200,
  "message": "会话已结束",
  "data": {
    "session_summary": {
      "session_id": "770e8400-e29b-41d4-a716-446655440002",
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
      "建议加强对并发症的问诊",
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

### 2.8 获取训练报告

**GET** `/api/v1/training/sessions/{session_id}/report`

#### 成功响应 (200 OK)
```json
{
  "success": true,
  "code": 200,
  "data": {
    "report_id": "rpt-001",
    "session_id": "770e8400-e29b-41d4-a716-446655440002",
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
        // ... 其他维度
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

## 3. 错误码定义

| 错误码 | 错误类型 | 描述 |
|-------|---------|------|
| 400 | Bad Request | 请求参数错误 |
| 401 | Unauthorized | 未认证或token过期 |
| 403 | Forbidden | 无权限访问 |
| 404 | Not Found | 资源不存在 |
| 409 | Conflict | 资源冲突（如已有进行中的会话） |
| 422 | Unprocessable Entity | 业务逻辑错误 |
| 500 | Internal Server Error | 服务器内部错误 |
| 503 | Service Unavailable | 服务不可用 |

---

**文档版本**: 1.0
**创建日期**: 2026-01-21
**审核状态**: 待审核
