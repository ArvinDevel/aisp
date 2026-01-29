from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from enum import Enum


class SOAPStage(str, Enum):
    S = "S"
    O = "O"
    A = "A"
    P = "P"


class MessageType(str, Enum):
    question = "question"
    answer = "answer"
    exam_request = "exam_request"
    diagnosis = "diagnosis"
    plan = "plan"
    empathy = "empathy"
    closure = "closure"


class DimensionType(str, Enum):
    history_completeness = "history_completeness"
    clinical_relevance = "clinical_relevance"
    clinical_reasoning = "clinical_reasoning"
    communication = "communication"
    risk_awareness = "risk_awareness"
    followup_plan = "followup_plan"


class SessionState(BaseModel):
    """Current session state."""

    soap_stage: SOAPStage
    turn_count: int
    coverage: float
    completed_stages: List[str]
    start_time: str
    last_update: str


class VariantData(BaseModel):
    """Case variant data."""

    id: str
    template_id: str
    patient_info: Dict[str, Any]
    personality: Dict[str, Any]
    medical_info: Dict[str, Any]
    history_elements: List[Dict[str, Any]]


class OrchestrationRequest(BaseModel):
    """Request for orchestration."""

    user_input: str
    message_type: MessageType = MessageType.question
    session_state: SessionState
    variant_data: VariantData
    metadata: Optional[Dict[str, Any]] = None


class AgentOutput(BaseModel):
    """Output from an agent."""

    agent_name: str
    output: Dict[str, Any]


class OrchestrationResponse(BaseModel):
    """Response from orchestration."""

    response: str
    updated_scores: Dict[DimensionType, int]
    soap_stage: SOAPStage
    should_end: bool
    feedback: Optional[str] = None


class DiagnosisEvaluation(BaseModel):
    """Diagnosis evaluation result."""

    primary_accuracy: float
    differential_completeness: float
    reasoning_logic: float


class PlanEvaluation(BaseModel):
    """Treatment plan evaluation result."""

    medication_rationality: float
    education_completeness: float
    followup_reasonableness: float


class ExamEvaluation(BaseModel):
    """Auxiliary exam evaluation result."""

    rationale_score: float
    feedback: str


class ErrorResponse(BaseModel):
    """Error response."""

    detail: str
    error_type: Optional[str] = None


class HealthResponse(BaseModel):
    """Health check response."""

    status: str
    service: str
    version: str
    timestamp: str
