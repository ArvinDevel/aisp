"""
Integration tests for AI Service
"""

import pytest
from httpx import AsyncClient
from app.main import app
from app.models.schemas import (
    OrchestrationRequest, SessionState, VariantData, SOAPStage
)


@pytest.fixture
def session_state():
    """Test session state fixture"""
    return SessionState(
        soap_stage=SOAPStage.S,
        turn_count=3,
        coverage=0.6,
        completed_stages=["S"],
        start_time="2024-01-01T10:00:00Z",
        last_update="2024-01-01T10:03:00Z"
    )


@pytest.fixture
def variant_data():
    """Test variant data fixture"""
    return VariantData(
        id="test-variant-1",
        template_id="test-template-1",
        patient_info={
            "name": "张三",
            "age": 52,
            "gender": "male",
            "chief_complaint": "多饮、多食、多尿2月余"
        },
        personality={
            "baseline_emotion": "cooperative",
            "anxiety_level": 0.4,
            "cooperation_level": 0.8
        },
        medical_info={
            "diagnosis": "2型糖尿病",
            "chief_complaint": "多饮多尿",
            "key_symptoms": [
                {"name": "口渴", "visibility": "explicit"},
                {"name": "多尿", "visibility": "explicit"}
            ],
            "risk_factors": ["糖尿病家族史"]
        },
        history_elements=[]
    )


@pytest.mark.asyncio
class TestAIServiceIntegration:
    """Integration tests for AI Service"""

    async def test_orchestration_endpoint(self, session_state, variant_data):
        """Test orchestration endpoint"""
        async with AsyncClient(app=app, base_url="http://testserver") as client:
            request_data = {
                "user_input": "您好，我最近总是口渴，想喝很多水",
                "message_type": "question",
                "session_state": session_state.dict(),
                "variant_data": variant_data.dict(),
                "metadata": {}
            }

            response = await client.post("/api/v1/orchestrate", json=request_data)

            assert response.status_code == 200
            data = response.json()

            assert "response" in data
            assert "updated_scores" in data
            assert "soap_stage" in data
            assert "should_end" in data
            assert isinstance(data["should_end"], bool)

    async def test_exam_evaluation_endpoint(self):
        """Test exam evaluation endpoint"""
        async with AsyncClient(app=app, base_url="http://testserver") as client:
            request_data = {
                "exam_types": ["blood_glucose", "hba1c"],
                "session_data": {
                    "session_id": "test-session-1",
                    "current_stage": "O"
                }
            }

            response = await client.post("/api/v1/evaluate-exam", json=request_data)

            assert response.status_code == 200
            data = response.json()

            assert "exam_results" in data
            assert "exam_rationale_score" in data
            assert isinstance(data["exam_rationale_score"], (int, float))

    async def test_diagnosis_evaluation_endpoint(self):
        """Test diagnosis evaluation endpoint"""
        async with AsyncClient(app=app, base_url="http://testserver") as client:
            request_data = {
                "primary_diagnosis": "2型糖尿病",
                "differential_diagnoses": [
                    {
                        "diagnosis": "1型糖尿病",
                        "probability": 0.1,
                        "reasoning": "年龄较大，起病隐匿"
                    }
                ],
                "reasoning": "典型三多一少症状，结合检查结果"
            }

            response = await client.post("/api/v1/evaluate-diagnosis", json=request_data)

            assert response.status_code == 200
            data = response.json()

            assert "diagnosis_score" in data
            assert "weighted_score" in data
            assert "feedback" in data

    async def test_plan_evaluation_endpoint(self):
        """Test plan evaluation endpoint"""
        async with AsyncClient(app=app, base_url="http://testserver") as client:
            request_data = {
                "medications": [
                    {
                        "name": "二甲双胍",
                        "dosage": "500mg",
                        "frequency": "每日2次",
                        "duration": "长期",
                        "target": "控制血糖"
                    }
                ],
                "lifestyle_guidance": ["饮食控制", "规律运动"],
                "patient_education": "糖尿病管理知识",
                "followup": {
                    "next_visit": "2周后复查",
                    "monitoring": "每日血糖监测",
                    "emergency_plan": "低血糖处理"
                }
            }

            response = await client.post("/api/v1/evaluate-plan", json=request_data)

            assert response.status_code == 200
            data = response.json()

            assert "plan_score" in data
            assert "weighted_score" in data
            assert "feedback" in data

    async def test_health_endpoint(self):
        """Test health check endpoint"""
        async with AsyncClient(app=app, base_url="http://testserver") as client:
            response = await client.get("/api/v1/health")

            assert response.status_code == 200
            data = response.json()

            assert data["status"] == "healthy"
            assert data["service"] == "AISP AI Service"
            assert "version" in data

    async def test_root_endpoint(self):
        """Test root endpoint"""
        async with AsyncClient(app=app, base_url="http://testserver") as client:
            response = await client.get("/")

            assert response.status_code == 200
            data = response.json()

            assert data["service"] == "AISP AI Service"
            assert "version" in data
            assert data["status"] == "running"

    async def test_ending_conditions_high_coverage(self, variant_data):
        """Test ending conditions with high coverage"""
        async with AsyncClient(app=app, base_url="http://testserver") as client:
            # 设置高覆盖率状态
            session_state = SessionState(
                soap_stage=SOAPStage.S,
                turn_count=5,
                coverage=0.95,  # 高覆盖率
                completed_stages=["S", "O", "A", "P"],
                start_time="2024-01-01T10:00:00Z",
                last_update="2024-01-01T10:05:00Z"
            )

            request_data = {
                "user_input": "我明白了医生的建议",
                "message_type": "closure",
                "session_state": session_state.dict(),
                "variant_data": variant_data.dict(),
                "metadata": {}
            }

            response = await client.post("/api/v1/orchestrate", json=request_data)

            assert response.status_code == 200
            data = response.json()

            assert data["should_end"] == True

    async def test_error_handling_invalid_request(self):
        """Test error handling for invalid requests"""
        async with AsyncClient(app=app, base_url="http://testserver") as client:
            # 发送无效请求
            request_data = {
                "invalid_field": "test"
            }

            response = await client.post("/api/v1/orchestrate", json=request_data)

            # 应该返回400错误
            assert response.status_code == 422
