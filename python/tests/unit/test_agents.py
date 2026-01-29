"""
Unit tests for AI agents
"""

import pytest
import asyncio
from unittest.mock import AsyncMock, MagicMock
from app.agents.director import DirectorAgent
from app.agents.physio_guard import PhysioGuardAgent
from app.agents.psycho_guard import PsychoGuardAgent
from app.agents.knowledge_retriever import KnowledgeRetrieverAgent
from app.models.schemas import (
    OrchestrationRequest, SessionState, VariantData, SOAPStage, DimensionType
)


class TestPhysioGuardAgent:
    """Test PhysioGuard Agent"""

    @pytest.fixture
    def agent(self):
        return PhysioGuardAgent()

    @pytest.fixture
    def session_state(self):
        return SessionState(
            soap_stage=SOAPStage.S,
            turn_count=5,
            coverage=0.8,
            completed_stages=["S"],
            start_time="2024-01-01T10:00:00Z",
            last_update="2024-01-01T10:05:00Z"
        )

    @pytest.fixture
    def variant_data(self):
        return VariantData(
            id="variant-1",
            template_id="template-1",
            patient_info={"name": "张三", "age": 52, "gender": "male"},
            personality={"baseline_emotion": "anxious", "anxiety_level": 0.8},
            medical_info={
                "chief_complaint": "多饮多尿",
                "key_symptoms": [{"name": "口渴", "visibility": "explicit"}],
                "risk_factors": ["糖尿病家族史"]
            },
            history_elements=[]
        )

    @pytest.mark.asyncio
    async def test_validate_normal_input(self, agent, session_state, variant_data):
        """Test normal input validation"""
        user_input = "我最近总是口渴，想喝水"

        result = await agent.validate(user_input, session_state, variant_data)

        assert result.agent_name == "physio_guard"
        assert "safety_risks" in result.output
        assert "medical_consistency" in result.output
        assert "allowed_facts" in result.output
        assert "validation_score" in result.output

    @pytest.mark.asyncio
    async def test_validate_dangerous_input(self, agent, session_state, variant_data):
        """Test dangerous input detection"""
        user_input = "我胸口很疼，呼吸困难"

        result = await agent.validate(user_input, session_state, variant_data)

        assert result.agent_name == "physio_guard"
        assert len(result.output["safety_risks"]) > 0
        assert "胸痛" in str(result.output["safety_risks"])


class TestPsychoGuardAgent:
    """Test PsychoGuard Agent"""

    @pytest.fixture
    def agent(self):
        return PsychoGuardAgent()

    @pytest.mark.asyncio
    async def test_analyze_emotion_anxious(self, agent, session_state, variant_data):
        """Test anxious emotion analysis"""
        user_input = "我很担心我的病情，晚上睡不着觉"

        result = await agent.analyze_emotion(user_input, session_state, variant_data)

        assert result.agent_name == "psycho_guard"
        assert result.output["user_emotion"] == "anxious"
        assert "安慰性语言" in result.output["tone_suggestion"]

    @pytest.mark.asyncio
    async def test_analyze_emotion_cooperative(self, agent, session_state, variant_data):
        """Test cooperative emotion analysis"""
        user_input = "好的医生，我明白了，我会配合您"

        result = await agent.analyze_emotion(user_input, session_state, variant_data)

        assert result.agent_name == "psycho_guard"
        assert result.output["user_emotion"] == "cooperative"
        assert result.output["respect_score"] > 0.5


class TestKnowledgeRetrieverAgent:
    """Test KnowledgeRetriever Agent"""

    @pytest.fixture
    def agent(self):
        return KnowledgeRetrieverAgent()

    @pytest.mark.asyncio
    async def test_evaluate_coverage_improvement(self, agent, session_state, variant_data):
        """Test coverage improvement"""
        user_input = "我父亲有糖尿病，我已经52岁了"

        result = await agent.evaluate(user_input, session_state, variant_data)

        assert result.agent_name == "knowledge_retriever"
        assert "coverage" in result.output
        assert "clinical_relevance" in result.output
        assert result.output["coverage"] >= session_state.coverage

    @pytest.mark.asyncio
    async def test_evaluate_stage_transition(self, agent, session_state, variant_data):
        """Test SOAP stage transition"""
        user_input = "让我为您进行一下体格检查"

        result = await agent.evaluate(user_input, session_state, variant_data)

        assert result.agent_name == "knowledge_retriever"
        assert "stage_transition" in result.output
        assert result.output["stage_transition"]["transition"] == True
        assert result.output["stage_transition"]["to_stage"] == "O"


class TestDirectorAgent:
    """Test Director Agent"""

    @pytest.fixture
    def agent(self):
        return DirectorAgent()

    @pytest.fixture
    def orchestration_request(self, session_state, variant_data):
        return OrchestrationRequest(
            user_input="您好，我最近总是口渴",
            session_state=session_state,
            variant_data=variant_data
        )

    @pytest.mark.asyncio
    async def test_orchestrate_normal_flow(self, agent, orchestration_request):
        """Test normal orchestration flow"""
        result = await agent.orchestrate(orchestration_request)

        assert isinstance(result, dict)
        assert "response" in result
        assert "updated_scores" in result
        assert "soap_stage" in result
        assert "should_end" in result

    @pytest.mark.asyncio
    async def test_orchestrate_with_high_coverage(self, agent, session_state, variant_data):
        """Test orchestration with high coverage"""
        # 设置高覆盖率状态
        session_state.coverage = 0.95

        request = OrchestrationRequest(
            user_input="我明白了治疗方案",
            session_state=session_state,
            variant_data=variant_data
        )

        result = await agent.orchestrate(request)

        assert result["should_end"] == True
